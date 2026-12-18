import { useSyncExternalStore } from "react";
import { optionGroupingStore } from "@/design/optionGrouping/optionGroupingStore";

function getOptionGrouping(): boolean {
  return optionGroupingStore.enabled;
}

function subscribeOptionGrouping(listener: () => void): () => void {
  optionGroupingStore.listeners.add(listener);
  return () => optionGroupingStore.listeners.delete(listener);
}

export function useOptionGrouping(): boolean {
  return useSyncExternalStore(subscribeOptionGrouping, getOptionGrouping, () => true);
}
