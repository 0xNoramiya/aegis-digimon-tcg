import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
import uuid
import zipfile
import stat
from pathlib import Path


SOURCE = '28cb837fcfbaed451513f0288974d70d858b14de'
TITLE = 'four signed-in players keep their pools through two played Swiss BO3 rounds'
SPEC_HASH = '5764fd07b5696de91feebf48ad82912ae0b66725611faba02eeb6db9a7c139ac'
PREFIX = 'tools/ci/sealed-swiss-media28'
ALLOW = {'.github/workflows/sealed-swiss-media28.yml', PREFIX + '.py', PREFIX + '.spec.template', PREFIX + '-monitor.py', PREFIX + '-serve.py', PREFIX + '-art.zip', PREFIX + '.json'}


def _hash(path):
    with Path(path).open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def _save(out, name, value):
    (out / (name + '.json')).write_text(json.dumps(value, indent=2) + '\n')


def _git(root, *args):
    return subprocess.check_output(['git', '-C', str(root), *args], env=dict(os.environ, GIT_OPTIONAL_LOCKS='0'))


def _source(root):
    head = _git(root, 'rev-parse', 'HEAD').decode().strip()
    if head != SOURCE:
        raise ValueError('Wrong application HEAD')
    status = _git(root, 'status', '--porcelain=v1', '--untracked-files=all').decode()
    if status:
        raise ValueError('Application source is not clean: ' + status)
    files = {}
    for row in _git(root, 'ls-tree', '-rz', SOURCE).split(b'\0'):
        if not row:
            continue
        metadata, raw_name = row.split(b'\t', 1)
        mode, kind, expected = metadata.decode().split()
        name = raw_name.decode()
        path = root / name
        data = os.readlink(path).encode() if path.is_symlink() else path.read_bytes()
        actual_mode = '120000' if path.is_symlink() else '100755' if path.stat().st_mode & 0o111 else '100644'
        actual_blob = hashlib.sha1(b'blob ' + str(len(data)).encode() + b'\0' + data).hexdigest()
        if kind != 'blob' or mode != actual_mode or actual_blob != expected:
            raise ValueError('Application blob/mode mismatch: ' + name)
        files[name] = [mode, actual_blob]
    index = Path(_git(root, 'rev-parse', '--git-path', 'index').decode().strip())
    if not index.is_absolute():
        index = root / index
    return dict(head=head, files=files, rawIndexSHA256=_hash(index), logicalIndexSHA256=hashlib.sha256(_git(root, 'ls-files', '--stage', '-z')).hexdigest(), status=status)


def _inventory(root):
    return {str(path.relative_to(root)): _hash(path) for path in sorted(root.rglob('*')) if path.is_file() and not path.is_symlink()}


def _monitor_bytes(raw, profile):
    if profile == 'browser':
        return raw
    if profile != 'build':
        raise ValueError('Unknown profile')
    replacements = [('8192 * 1024', '4608 * 1024'), ('8192MiB admission', '4608MiB admission'), ('6144 * 1024', '3072 * 1024'), ('6144MiB sampled', '3072MiB sampled'), ('2048 * 1024', '512 * 1024'), ('2048MiB independent', '512MiB independent')]
    result = raw
    for old, new in replacements:
        if result.count(old) != 1:
            raise ValueError('Monitor profile seam changed: ' + old)
        result = result.replace(old, new)
    reverse = result
    for old, new in reversed(replacements):
        reverse = reverse.replace(new, old)
    if reverse != raw:
        raise ValueError('Monitor profile inverse failed')
    return result


def _run(code, name, command, root, env, out):
    stage = out / name
    stage.mkdir(mode=0o700)
    namespace = dict(ROOT=root, OUT=stage, ENV=env)
    exec(compile(code, '<verified-media28-monitor>', 'exec'), namespace)
    namespace['run'](name, command, cwd=root)
    result = json.loads((stage / (name + '-exit.json')).read_text())
    if result['exit'] != 0 or result['guard'] is not None or not result['ownedChildrenAbsent']:
        raise RuntimeError('Stage not accepted: ' + name)
    return result


def _project(raw, root):
    text = raw.replace('__SOURCE_ROOT__', str(root))
    if text.replace(str(root), '__SOURCE_ROOT__') != raw:
        raise ValueError('Projection inverse failed')
    if text.count('test("' + TITLE + '"') != 1 or text.count('test.setTimeout(480_000);') != 1:
        raise ValueError('Wrong original case/budget')
    if text.count('recordVideo:') != 1 or 'await pages[0]!.video()!.saveAs' not in text:
        raise ValueError('Actual actor recording owner missing')
    return text


def _native(report):
    rows = []
    def visit(suites):
        for suite in suites:
            for spec in suite.get('specs', []):
                for test in spec.get('tests', []):
                    rows.append(dict(file=spec.get('file'), title=spec['title'], project=test.get('projectName'), expectedStatus=test.get('expectedStatus'), results=test.get('results', [])))
            visit(suite.get('suites', []))
    visit(report.get('suites', []))
    if len(rows) != 1:
        raise ValueError('Expected exactly one native case')
    row = rows[0]
    if Path(row['file']).name != 'sealed-swiss-rounds.spec.ts' or row['title'] != TITLE or row['project'] != 'chromium' or row['expectedStatus'] != 'passed' or len(row['results']) != 1:
        raise ValueError('Native identity mismatch')
    result = row['results'][0]
    if result['status'] != 'passed' or result.get('retry', 0) != 0 or result.get('errors'):
        raise ValueError('Native case did not pass retry0')
    return rows


def _service(cid, out):
    if not re.fullmatch('[0-9a-f]{64}', cid):
        raise ValueError('Invalid exact job service ID')
    value = json.loads(subprocess.check_output(['docker', 'inspect', cid], text=True))[0]
    if value['Id'] != cid or value['Config']['Image'] != 'postgres:16-alpine' or value['HostConfig']['Memory'] != 1536 * 1024**2 or not value['State']['Running']:
        raise ValueError('Wrong job PostgreSQL service owner/profile')
    _save(out, 'postgres-owner', dict(id=cid, image=value['Config']['Image'], memoryBytes=value['HostConfig']['Memory'], running=True))


def _database_snapshot(cid):
    sql = 'SELECT oid,nspname FROM pg_namespace ORDER BY oid; SELECT count(*) FROM pg_stat_activity WHERE datname=current_database() AND pid<>pg_backend_pid();'
    return subprocess.check_output(['docker', 'exec', cid, 'psql', '-U', 'postgres', '-d', 'aegis_sealed_test', '-XAtc', sql], text=True)


def _dependencies(root):
    lock = _hash(root / 'pnpm-lock.yaml')
    if lock != _hash(root / 'node_modules/.pnpm/lock.yaml'):
        raise ValueError('Installed lock mismatch')
    links = {}
    for owner in ['apps/api', 'apps/web']:
        path = root / owner / 'node_modules/@aegis/shared'
        if path.resolve() != root / 'packages/shared':
            raise ValueError('Foreign workspace dependency')
        links[owner] = os.readlink(path)
    return dict(lockSHA256=lock, workspaceLinks=links, manifests={name: _hash(root / name) for name in ['package.json', 'apps/api/package.json', 'apps/web/package.json', 'packages/shared/package.json', 'pnpm-workspace.yaml']}, evidenceLevel='Frozen-lock and same-root workspace-link receipt; not immutable executable provenance')


def _prepare_art(ci, root, out, binding):
    owner = root / 'packages/shared/src/cards/mirroredCardImageUrl.ts'
    if '"/assets/card-images"' not in owner.read_text():
        raise ValueError('Owning artwork route changed')
    program = "const {findBoosterProduct}=await import(process.env.SWISS_MEDIA_SOURCE_ROOT+'/packages/shared/dist/packOpening/findBoosterProduct.js');const {cardImageUrls}=await import(process.env.SWISS_MEDIA_SOURCE_ROOT+'/packages/shared/dist/cards/images.js');const p=findBoosterProduct('EX13');if(!p)throw Error('Missing EX13');const names=new Set(['BT1-016.webp']);for(const x of p.printings){names.add(x.cardId+'.webp');if(x.artId)names.add(x.artId+'.webp');const u=cardImageUrls(x.cardId,x.artId)[0];if(!u?.startsWith('/assets/card-images/'))throw Error('Wrong image owner');names.add(u.split('?')[0].split('/').pop());}console.log(JSON.stringify([...names].sort()));"
    names = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', program], text=True))
    expected = binding['artwork']['members']
    if names != sorted(expected):
        raise ValueError('Actual selected product/image-owner closure changed')
    folder = out / 'card-images'
    folder.mkdir(mode=0o700)
    with zipfile.ZipFile(ci / (PREFIX + '-art.zip')) as archive:
        if sorted(archive.namelist()) != names or len(archive.namelist()) != len(names):
            raise ValueError('Artwork archive member allowlist mismatch')
        for name in names:
            info = archive.getinfo(name)
            row = expected[name]
            if not re.fullmatch(r'[A-Za-z0-9_-]+\.webp', name) or not stat.S_ISREG(info.external_attr >> 16) or (info.external_attr >> 16) & 0o111 or info.file_size != row['bytes'] or info.file_size > 5 * 1024**2 or info.CRC != row['crc32']:
                raise ValueError('Invalid bound artwork member')
            data = archive.read(name)
            if hashlib.sha256(data).hexdigest() != row['sha256'] or data[:4] != b'RIFF' or data[8:12] != b'WEBP':
                raise ValueError('Artwork bytes mismatch')
            (folder / name).write_bytes(data)
    _save(out, 'artwork-closure', dict(source=SOURCE, owningRouteSHA256=_hash(owner), selectedProduct='EX13', members=expected, origin='Byte-identical finite subset of original approved local capture card-image cache', remoteOriginFreshFetchClaim=False, nativeRecorderPreflightRepeated=False))


def _review_media(video, root, env, out, monitor):
    review = out / 'review'
    review.mkdir(mode=0o700)
    _run(monitor, 'video-probe', ['ffprobe', '-v', 'error', '-count_frames', '-show_entries', 'stream=codec_name,width,height,avg_frame_rate,nb_read_frames:format=duration,size', '-of', 'json', str(video)], root, env, out)
    probe = json.loads((out / 'video-probe/video-probe.log').read_text())
    duration = float(probe['format']['duration'])
    stream = probe['streams'][0]
    if duration <= 0 or int(stream['nb_read_frames']) <= 0 or [stream['width'], stream['height']] != [1440, 1000]:
        raise ValueError('Actual actor recording metadata invalid')
    _run(monitor, 'video-full-decode', ['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(video), '-map', '0:v:0', '-f', 'null', '-'], root, env, out)
    filters = "fps=1,scale=320:-1,drawtext=text='%{pts\\:hms}':x=4:y=4:fontsize=14:fontcolor=white:box=1:boxcolor=black,tile=4x4"
    _run(monitor, 'video-contacts', ['ffmpeg', '-v', 'error', '-threads', '2', '-i', str(video), '-vf', filters, '-q:v', '4', str(review / 'contact-%02d.jpg')], root, env, out)
    frames = []
    for number, seconds in enumerate([duration * 0.15, duration * 0.5, duration * 0.9]):
        path = review / ('full-' + str(number + 1) + '.png')
        _run(monitor, 'video-frame-' + str(number + 1), ['ffmpeg', '-v', 'error', '-threads', '2', '-ss', str(seconds), '-i', str(video), '-frames:v', '1', str(path)], root, env, out)
        frames.append(dict(seconds=seconds, path=str(path.relative_to(out)), sha256=_hash(path)))
    _save(out, 'media-review-handoff', dict(source=SOURCE, originalVideo=str(video.relative_to(out)), videoSHA256=_hash(video), probe=probe, fullDecodeExit=0, contacts={str(path.relative_to(out)): _hash(path) for path in review.glob('contact-*.jpg')}, selectedOriginalResolutionFrames=frames, clockControlled=True, sampledNotExhaustivePrivacyReview=True, parentVisualApprovalPending=True, publicUploadAuthorized=False))


def main():
    os.umask(0o077)
    if os.environ.get('GITHUB_REPOSITORY') != '0xNoramiya/aegis-digimon-tcg' or os.environ.get('GITHUB_REF') != 'refs/heads/ci/sealed-swiss-media28' or os.environ.get('SWISS_MEDIA_SOURCE') != SOURCE:
        raise ValueError('Unauthorized fork/ref/source')
    ci = Path(__file__).resolve().parents[2]
    root = Path(os.environ['SWISS_MEDIA_SOURCE_ROOT']).resolve()
    out = Path(os.environ['SWISS_MEDIA_OUT']).resolve()
    if out.is_symlink() or not out.is_dir() or out.stat().st_mode & 0o777 != 0o700:
        raise ValueError('Fresh owned mode0700 output required')
    head = _git(ci, 'rev-parse', 'HEAD').decode().strip()
    if head != os.environ['GITHUB_SHA']:
        raise ValueError('Wrong CI helper HEAD')
    subprocess.run(['git', '-C', str(ci), 'merge-base', '--is-ancestor', SOURCE, head], check=True)
    changed = set(_git(ci, 'diff', '--name-only', SOURCE, head).decode().splitlines())
    if changed != ALLOW:
        raise ValueError('CI-only exact path allowlist mismatch: ' + repr(changed))
    binding = json.loads((ci / (PREFIX + '.json')).read_text())
    for name, digest in binding['fileSHA256'].items():
        if _hash(ci / name) != digest:
            raise ValueError('CI binding mismatch: ' + name)
    if binding['source'] != SOURCE or _hash(root / 'apps/web/e2e/sealed-swiss-rounds.spec.ts') != SPEC_HASH:
        raise ValueError('Owning source spec mismatch')
    before = _source(root)
    with gzip.open(out / 'source-before.json.gz', 'wt') as stream:
        json.dump(before, stream, separators=(',', ':'))
    env = dict(os.environ, NODE_OPTIONS='--max-old-space-size=2048', PYTHONDONTWRITEBYTECODE='1', GIT_OPTIONAL_LOCKS='0')
    raw_monitor = (ci / (PREFIX + '-monitor.py')).read_text()
    build_monitor = _monitor_bytes(raw_monitor, 'build')
    failures = []
    success = False
    cid = os.environ['SWISS_MEDIA_POSTGRES_SERVICE_ID']
    baseline = None
    outputs = None
    try:
        _service(cid, out)
        _save(out, 'toolchain', dict(node=subprocess.check_output(['node', '--version'], text=True).strip(), pnpm=subprocess.check_output(['pnpm', '--version'], text=True).strip()))
        if subprocess.check_output(['pnpm', '--version'], text=True).strip() != '10.30.1' or not subprocess.check_output(['node', '--version'], text=True).startswith('v26.'):
            raise ValueError('Wrong toolchain')
        _run(build_monitor, 'install', ['pnpm', 'install', '--frozen-lockfile', '--ignore-scripts'], root, env, out)
        _save(out, 'dependencies', _dependencies(root))
        _run(build_monitor, 'chromium-install', ['pnpm', '--filter', '@aegis/web', 'exec', 'playwright', 'install', '--with-deps', 'chromium'], root, env, out)
        _run(build_monitor, 'shared-build', ['pnpm', '--filter', '@aegis/shared', 'build'], root, env, out)
        _run(build_monitor, 'api-build', ['pnpm', '--filter', '@aegis/api', 'build'], root, env, out)
        dist = out / 'dist'
        builder = out / 'build.mjs'
        builder.write_text("import {pathToFileURL} from 'node:url';import path from 'node:path';const root=process.env.SWISS_WEB;const {build}=await import(pathToFileURL(path.join(root,'node_modules/vite/dist/node/index.js')));await build({root,configFile:path.join(root,'vite.config.ts'),build:{outDir:process.env.SWISS_DIST,rollupOptions:{input:[path.join(root,'index.html'),path.join(root,'e2e/harness.html'),path.join(root,'e2e/sealed.html')]}}});\n")
        env.update(SWISS_WEB=str(root / 'apps/web'), SWISS_DIST=str(dist), VITE_AEGIS_DEPLOYMENT_MODE='direct', VITE_AEGIS_API_URL='ws://127.0.0.1:2569', VITE_GOOGLE_CLIENT_ID='e2e-client.apps.googleusercontent.com')
        _run(build_monitor, 'web-build', ['node', str(builder)], root, env, out)
        outputs = {str(path): _inventory(path) for path in [root / 'packages/shared/dist', root / 'apps/api/dist', dist]}
        _save(out, 'fresh-build-outputs', outputs)
        if _source(root) != before:
            raise ValueError('Source/index changed during bootstrap')
        generated = out / 'generated'
        generated.mkdir(mode=0o700)
        (generated / 'node_modules').symlink_to(root / 'apps/web/node_modules', target_is_directory=True)
        (generated / 'package.json').write_text('{"type":"module"}\n')
        template = (ci / (PREFIX + '.spec.template')).read_text()
        (generated / 'sealed-swiss-rounds.spec.ts').write_text(_project(template, root))
        receipts = out / 'schema-receipts'
        receipts.mkdir(mode=0o700)
        raw = out / 'raw'
        raw.mkdir(mode=0o700)
        config = out / 'playwright.config.ts'
        config.write_text('import config from ' + json.dumps(str(root / 'apps/web/playwright.config.ts')) + ';\nexport default {...config,testDir:' + json.dumps(str(generated)) + ',testMatch:["sealed-swiss-rounds.spec.ts"],tsconfig:' + json.dumps(str(root / 'apps/web/e2e/tsconfig.json')) + ',use:{...config.use,trace:"off"},webServer:{...config.webServer,command:' + json.dumps('python3 -B ' + str(ci / (PREFIX + '-serve.py'))) + ',cwd:' + json.dumps(str(root / 'apps/web')) + '}};\n')
        env.pop('NODE_TEST_CONTEXT', None)
        env.update(CI='true', AEGIS_SEALED_EVIDENCE_DIR=str(raw), AEGIS_RECORD_SEALED='true', AEGIS_DISPOSABLE_SCHEMA_CATALOG_LOCK='true', AEGIS_SOCIAL_SCHEMA_SOURCE_SHA=SOURCE, AEGIS_SOCIAL_SCHEMA_TASK_NONCE=str(uuid.uuid4()), AEGIS_SOCIAL_SCHEMA_RECEIPT_OUT=str(receipts), PLAYWRIGHT_JSON_OUTPUT_FILE=str(out / 'native.json'), PWTEST_CACHE_DIR=str(out / 'playwright-cache'))
        _prepare_art(ci, root, out, binding)
        baseline = _database_snapshot(cid)
        (out / 'database-before.txt').write_text(baseline)
        if not baseline.rstrip().endswith('\n0'):
            raise ValueError('Preexisting database sessions')
        _save(out, 'capture-contract', dict(source=SOURCE, ci=head, nativeCases=1, applicationBudgetMs=480000, stageDeadlineSeconds=600, sampledOwnedRSSMiB=6144, nodeHeapMiB=2048, reserveMiB=2048, prelaunchAvailableMiB=8192, actualPrelaunchMemAvailableKiB=int(next(line.split()[1] for line in Path('/proc/meminfo').read_text().splitlines() if line.startswith('MemAvailable:'))), databaseMemoryMiB=1536, inputProjectionSHA256=_hash(generated / 'sealed-swiss-rounds.spec.ts'), recorderOwner='actual contexts[0]/pages[0].video()', physicalDevice=False, clockControlled=True, trace='off', preflightRepeated=False))
        _run(raw_monitor, 'capture', ['node', str(root / 'apps/web/node_modules/@playwright/test/cli.js'), 'test', '--config', str(config), '--project=chromium', '--workers=1', '--retries=0', '--max-failures=1', '--output', str(out / 'playwright'), '--reporter=json'], root / 'apps/web', env, out)
        rows = _native(json.loads((out / 'native.json').read_text()))
        journey = json.loads((raw / 'two-round-swiss.json').read_text())
        if journey['games'] != 8 or journey['poolsConserved'] != 4 or journey['errors']:
            raise ValueError('Original journey outcomes missing')
        video = raw / 'swiss-player.webm'
        if video.is_symlink() or not video.is_file() or video.stat().st_size == 0:
            raise ValueError('Final actual actor video missing')
        _save(out, 'native-accepted', dict(source=SOURCE, rows=rows, videoPath=str(video.relative_to(out)), videoSHA256=_hash(video), bytes=video.stat().st_size, fixtureCreated=True, twoRoundsEightSurrenderGames=True, thirdRoundUnplayed=True, privacyVisualReviewPending=True, publicUploadAuthorized=False))
        success = True
        _review_media(video, root, env, out, build_monitor)
    except BaseException as error:
        failures.append(dict(kind='primary', error=repr(error)))
    finally:
        for name, callback in [('source-final', lambda: _source(root)), ('dependencies-final', lambda: _dependencies(root))]:
            try:
                value = callback()
                if name == 'source-final':
                    with gzip.open(out / 'source-final.json.gz', 'wt') as stream:
                        json.dump(value, stream, separators=(',', ':'))
                    if value != before:
                        raise ValueError('Source/index final mismatch')
                else:
                    _save(out, name, value)
                    initial = out / 'dependencies.json'
                    if initial.exists() and value != json.loads(initial.read_text()):
                        raise ValueError('Dependencies final mismatch')
            except BaseException as error:
                failures.append(dict(kind=name, error=repr(error)))
        if outputs is not None:
            try:
                if outputs != {path: _inventory(Path(path)) for path in outputs}:
                    raise ValueError('Build outputs changed during capture')
            except BaseException as error:
                failures.append(dict(kind='build-final', error=repr(error)))
        if baseline is not None:
            try:
                final = _database_snapshot(cid)
                (out / 'database-after.txt').write_text(final)
                if baseline != final:
                    raise ValueError('Fixture catalog/session retirement mismatch')
                _save(out, 'fixture-retirement', dict(source=SOURCE, serviceID=cid, schemaCatalogExact=True, otherSessionsZero=True, serviceCleanupOwner='GitHub Actions job service cleanup', serviceRemovalNotClaimed=True, receiptFiles={path.name: _hash(path) for path in (out / 'schema-receipts').glob('*') if path.is_file()}))
            except BaseException as error:
                failures.append(dict(kind='fixture-retirement', error=repr(error)))
        _save(out, 'result', dict(source=SOURCE, ci=head, accepted=success and not failures, nativeCaptureCompleted=success, failures=failures, visualPrivacyReviewPending=True, publicUploadAuthorized=False))
    if failures or not success:
        raise RuntimeError('Swiss media capture unaccepted; see result.json')


if __name__ == '__main__':
    main()
