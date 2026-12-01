import ctypes
import hashlib
import threading
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import sys
import time
STAGE_LOCK = threading.Lock()

def save(name, data):
    (OUT / (name + ".json")).write_text(json.dumps(data, indent=2) + "\n")

def identity(pid):
    try:
        fields = Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()
        return int(fields[1]), fields[19], fields[0]
    except (FileNotFoundError, ProcessLookupError):
        return None

def direct_children():
    return [int(pid) for pid in Path(f"/proc/self/task/{os.getpid()}/children").read_text().split()]

def prepare_ownership():
    if threading.active_count() != 1 or len(list(Path("/proc/self/task").iterdir())) != 1:
        raise RuntimeError("Stage ownership requires a single-threaded serialized runner")
    initial = {pid: identity(pid) for pid in direct_children()}
    if initial:
        raise RuntimeError("Preexisting children forbid stage ownership: " + json.dumps(initial))
    if ctypes.CDLL(None, use_errno=True).prctl(36, 1, 0, 0, 0) != 0:
        raise RuntimeError("Linux child subreaper required")
    fd = os.pidfd_open(os.getpid())
    try:
        signal.pidfd_send_signal(fd, 0)
    finally:
        os.close(fd)
    return initial

def processes(group, owned):
    table = {}
    for path in Path("/proc").iterdir():
        if path.name.isdigit():
            row = identity(int(path.name))
            if row:
                table[int(path.name)] = row
    for pid in direct_children():
        row = identity(pid)
        if row:
            table[pid] = row
    live = {pid for pid, row in table.items() if row[0] == os.getpid() or owned.get(pid) == row[1]}
    while True:
        expanded = live | {pid for pid, row in table.items() if row[0] in live}
        if expanded == live:
            break
        live = expanded
    result = []
    for pid in sorted(live):
        owned[pid] = table[pid][1]
        if table[pid][2] != "Z":
            try:
                rss = next((int(s.split()[1]) for s in Path(f"/proc/{pid}/status").read_text().splitlines() if s.startswith("VmRSS:")), 0)
                result.append((pid, rss))
            except (FileNotFoundError, ProcessLookupError):
                pass
    return result

def signal_identity(pid, ticks, sig):
    try:
        fd = os.pidfd_open(pid)
    except ProcessLookupError:
        return False
    try:
        row = identity(pid)
        if row is None or row[1] != ticks:
            return False
        try:
            signal.pidfd_send_signal(fd, sig)
            return True
        except ProcessLookupError:
            return False
    finally:
        os.close(fd)

def terminate(group, owned, sig, signals):
    for pid, _ in processes(group, owned):
        if signal_identity(pid, owned[pid], sig):
            signals.append(dict(pid=pid, startTicks=owned[pid], signal=int(sig)))

def reap_owned(child, owned):
    child.poll()
    for pid, ticks in list(owned.items()):
        row = identity(pid)
        if pid != child.pid and row and row[0] == os.getpid() and row[1] == ticks:
            try:
                os.waitpid(pid, os.WNOHANG)
            except ChildProcessError:
                pass

def available():
    return int(re.search(r"^MemAvailable:\s+(\d+)", Path("/proc/meminfo").read_text(), re.M)[1])

def run(name, argv, cwd=ROOT):
    if not STAGE_LOCK.acquire(blocking=False):
        raise RuntimeError("Concurrent stages forbidden")
    try:
        return run_owned(name, argv, cwd)
    finally:
        STAGE_LOCK.release()

def run_owned(name, argv, cwd):
    start = time.monotonic()
    peak = 0
    reason = None
    owned = {}
    signals = []
    if available() < 8192 * 1024:
        raise RuntimeError("Insufficient MemAvailable for authorized Swiss browser 8192MiB admission")
    initial = prepare_ownership()
    with (OUT / (name + ".log")).open("w") as log:
        child = subprocess.Popen(argv, cwd=cwd, env=ENV, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
        while True:
            live = processes(child.pid, owned)
            rss = sum(v for _, v in live)
            peak = max(peak, rss)
            if rss > 6144 * 1024:
                reason = "6144MiB sampled owned process-tree RSS guard"
            if available() < 2048 * 1024:
                reason = "2048MiB independent system MemAvailable headroom"
            if time.monotonic() - start > 600:
                reason = "600-second original stage budget"
            if child.poll() is not None or reason:
                break
            time.sleep(0.2)
        survivors = processes(child.pid, owned)
        peak = max(peak, sum(v for _, v in survivors))
        if survivors and child.poll() is not None:
            reason = reason or "owned descendants survived stage exit"
        cleanup_start = time.monotonic()
        deadline = cleanup_start + 10
        while True:
            live = processes(child.pid, owned)
            peak = max(peak, sum(v for _, v in live))
            reap_owned(child, owned)
            remaining = {pid: ticks for pid, ticks in owned.items() if (row := identity(pid)) and row[1] == ticks}
            if not remaining and not direct_children():
                break
            if time.monotonic() >= deadline:
                reason = reason or "Owned cleanup deadline exceeded"
                break
            terminate(child.pid, owned, signal.SIGTERM if time.monotonic() < cleanup_start + 5 else signal.SIGKILL, signals)
            time.sleep(0.05)
        processes(child.pid, owned)
        reap_owned(child, owned)
        final = [pid for pid, ticks in owned.items() if (row := identity(pid)) and row[1] == ticks]
        final_children = direct_children()
        code = child.poll()
        if final or final_children:
            reason = reason or "Owned children remain after cleanup"
    receipt = dict(argv=argv, exit=code, guard=reason, peakRSSKiB=peak, rssPolicy="Sampled owned process-tree RSS; not a cgroup hard peak", elapsedSeconds=time.monotonic()-start, survivingPids=[p for p, _ in survivors], observedPidStarttimes=owned, initialChildren=initial, signals=signals, finalOwnedPids=final, finalDirectChildren=final_children, ownedChildrenAbsent=not final and not final_children, cleanupBoundSeconds=10, cleanupElapsedSeconds=time.monotonic()-cleanup_start)
    save(name + "-exit", receipt)
    if code != 0 or reason:
        raise RuntimeError(name + " failed; see retained log and exit receipt")
