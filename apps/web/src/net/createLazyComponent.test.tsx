// @vitest-environment jsdom
import { expect, it, vi } from "vitest";
import { Suspense } from "react";
import { render, screen } from "@testing-library/react";
import { createLazyComponent } from "@/net/createLazyComponent";

it("loads the chunk again when the browser names no chunk URL in the failure", async () => {
  const load = vi
    .fn<() => Promise<{ Screen: () => string }>>()
    .mockRejectedValueOnce(new TypeError("Importing a module script failed."))
    .mockResolvedValueOnce({ Screen: () => "loaded" });
  const Screen = createLazyComponent({ load, pick: (module) => module.Screen });
  render(
    <Suspense fallback="loading">
      <Screen />
    </Suspense>,
  );
  await screen.findByText("loaded");
  expect(load).toHaveBeenCalledTimes(2);
});
