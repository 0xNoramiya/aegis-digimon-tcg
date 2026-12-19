export const OPTION_GROUPING_STORAGE_KEY = "aegis.field.group-options";

function readOptionGrouping(): boolean {
  try {
    return localStorage.getItem(OPTION_GROUPING_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export const optionGroupingStore = {
  enabled: readOptionGrouping(),
  listeners: new Set<() => void>(),
};
