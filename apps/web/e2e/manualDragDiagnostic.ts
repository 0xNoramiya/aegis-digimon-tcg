import type { Page, TestInfo } from "@playwright/test";

type DiagnosticParams = { page: Page; use: (page: Page) => Promise<void>; testInfo: TestInfo };

export async function manualDragDiagnostic({ page, use, testInfo }: DiagnosticParams) {
  if (testInfo.title !== "dragging Agumon onto an occupied breeding stack preserves its egg without drawing") {
    await use(page);
    return;
  }
  await page.addInitScript(() => {
    const state = {
      version: 1,
      timingPerturbation:
        "Passive DOM layout/style/animation reads can perturb timing; an instrumented pass is not a historical fix",
      eventLimit: 72,
      byteLimit: 393216,
      bytes: 0,
      dropped: 0,
      failures: 0,
      binding: null as unknown,
      events: [] as unknown[],
    };
    const rect = (element: Element) => {
      const value = element.getBoundingClientRect();
      return { x: value.x, y: value.y, width: value.width, height: value.height };
    };
    const describe = (target: EventTarget | null) => {
      if (!(target instanceof Element))
        return { kind: target === window ? "window" : target === document ? "document" : "other" };
      const slot = target.closest("[data-hand-instance-id], [data-hand-hover-instance-id]");
      const image = target instanceof HTMLImageElement ? target : target.querySelector("img");
      return {
        tag: target.tagName,
        classes: String(target.className).slice(0, 200),
        testId: target.getAttribute("data-testid"),
        drop: target.getAttribute("data-drop"),
        instanceId: slot?.getAttribute("data-hand-instance-id") ?? slot?.getAttribute("data-hand-hover-instance-id"),
        portal: Boolean(target.closest("[data-hand-hover-instance-id]")),
        art: image?.getAttribute("src")?.match(/(?:BT|ST|EX|P)\d*-\d{3}/)?.[0] ?? null,
        rect: rect(target),
      };
    };
    const geometry = (element: Element) => {
      const style = getComputedStyle(element);
      return {
        ...describe(element),
        style: Object.fromEntries(
          [
            "transform",
            "transform-origin",
            "z-index",
            "position",
            "pointer-events",
            "visibility",
            "display",
            "opacity",
            "overflow",
            "width",
            "height",
          ].map((key) => [key, style.getPropertyValue(key)]),
        ),
        animations: element
          .getAnimations()
          .slice(0, 4)
          .map((animation) => ({
            playState: animation.playState,
            currentTime: String(animation.currentTime),
            playbackRate: animation.playbackRate,
            timing: animation.effect?.getComputedTiming(),
          })),
      };
    };
    const sample = (x: number, y: number) => ({
      hit: describe(document.elementFromPoint(x, y)),
      hitStack: document.elementsFromPoint(x, y).slice(0, 8).map(describe),
      hand: [...document.querySelectorAll('[data-testid="hand"] [data-hand-instance-id]')].slice(0, 64).map(geometry),
      portals: [...document.querySelectorAll("[data-hand-hover-instance-id]")].slice(0, 3).map(geometry),
      ghost: [...document.querySelectorAll('[data-testid="drag-ghost"]')].slice(0, 1).map(geometry),
      viewport: { width: innerWidth, height: innerHeight, scrollX, scrollY },
    });
    const append = (entry: unknown) => {
      const bytes = new TextEncoder().encode(JSON.stringify(entry)).length;
      const moving = (entry as { kind?: string }).kind === "pointermove";
      const byteLimit = moving ? 196608 : state.byteLimit;
      const eventLimit = moving ? 56 : state.eventLimit;
      if (state.events.length >= eventLimit || state.bytes + bytes > byteLimit) {
        state.dropped++;
        return;
      }
      state.events.push(entry);
      state.bytes += bytes;
    };
    const probe = {
      state,
      bind(value: {
        instanceId: string;
        origin: { x: number; y: number; width: number; height: number };
        destination: { x: number; y: number; width: number; height: number };
      }) {
        try {
          const selector = `[data-testid="hand"] [data-hand-instance-id="${value.instanceId}"]`;
          const x = value.origin.x + value.origin.width / 2;
          const y = value.origin.y + value.origin.height / 2;
          state.binding = {
            ...value,
            selector,
            measuredMouseOrigin: { x, y },
            at: performance.now(),
            matched: [...document.querySelectorAll(selector)].map(geometry),
          };
          append({ kind: "bind-original-measurements", at: performance.now(), ...sample(x, y) });
        } catch {
          state.failures++;
        }
      },
    };
    Object.assign(window, { __manualDragDiagnostic: probe });
    const capture = (event: Event) => {
      if (!state.binding || state.events.length >= state.eventLimit || state.bytes >= state.byteLimit) return;
      try {
        const pointer = event instanceof PointerEvent ? event : null;
        const mouse = event instanceof MouseEvent ? event : null;
        const x = mouse?.clientX ?? 0;
        const y = mouse?.clientY ?? 0;
        append({
          kind: event.type,
          at: performance.now(),
          trusted: event.isTrusted,
          phase: event.eventPhase,
          x,
          y,
          buttons: mouse?.buttons,
          button: mouse?.button,
          pointerId: pointer?.pointerId,
          pointerType: pointer?.pointerType,
          target: describe(event.target),
          composedPath: event.composedPath().slice(0, 12).map(describe),
          targetHasCapture:
            pointer && event.target instanceof Element ? event.target.hasPointerCapture(pointer.pointerId) : null,
          ...sample(x, y),
        });
      } catch {
        state.failures++;
      }
    };
    for (const type of [
      "pointerdown",
      "pointermove",
      "pointerup",
      "pointercancel",
      "gotpointercapture",
      "lostpointercapture",
      "dragstart",
      "drop",
    ]) {
      window.addEventListener(type, capture, { capture: true, passive: true });
    }
  });
  try {
    await use(page);
  } finally {
    try {
      const diagnostic = await page.evaluate(() => {
        const probe = (window as Window & { __manualDragDiagnostic?: { state: unknown } }).__manualDragDiagnostic;
        return probe?.state ?? { missing: true };
      });
      const body = Buffer.from(JSON.stringify({ title: testInfo.title, status: testInfo.status, diagnostic }));
      if (body.length <= 524288) {
        await testInfo.attach("manual-drag-passive-diagnostic-v1", { body, contentType: "application/json" });
      } else {
        await testInfo.attach("manual-drag-passive-diagnostic-v1", {
          body: Buffer.from(JSON.stringify({ attachmentTooLarge: body.length })),
          contentType: "application/json",
        });
      }
    } catch (error) {
      try {
        await testInfo.attach("manual-drag-passive-diagnostic-collection-error", {
          body: Buffer.from(String(error).slice(0, 2048)),
          contentType: "text/plain",
        });
      } catch {
        process.stderr.write("Passive manual drag diagnostic collection failed; original result preserved\n");
      }
    }
  }
}
