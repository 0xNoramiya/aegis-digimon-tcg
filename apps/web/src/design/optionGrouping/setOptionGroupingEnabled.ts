import { OPTION_GROUPING_STORAGE_KEY, optionGroupingStore } from "@/design/optionGrouping/optionGroupingStore";

export function setOptionGroupingEnabled(enabled: boolean): void {
  if (optionGroupingStore.enabled === enabled) {
    return;
  }
  optionGroupingStore.enabled = enabled;
  try {
    localStorage.setItem(OPTION_GROUPING_STORAGE_KEY, String(enabled));
  } catch {}
  for (const listener of optionGroupingStore.listeners) {
    listener();
  }
}
