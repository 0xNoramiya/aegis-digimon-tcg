import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { I18nProvider } from "@/i18n/I18nProvider";
import { LogEntryList } from "@/game/log/LogEntryList";

afterEach(cleanup);

it("renders an ordered answer as a numbered list with repeated cards kept", () => {
  render(
    <I18nProvider>
      <LogEntryList
        list={{
          ordered: true,
          items: [
            { cardId: "EX13-018", text: "Coredramon" },
            { cardId: "EX13-018", text: "Coredramon" },
            { text: "Pending effect" },
          ],
        }}
      />
    </I18nProvider>,
  );

  const items = screen.getAllByRole("listitem");
  expect(screen.getByRole("list").tagName).toBe("OL");
  expect(items.map((item) => item.textContent)).toEqual([
    "Coredramon (EX13-018)",
    "Coredramon (EX13-018)",
    "Pending effect",
  ]);
});
