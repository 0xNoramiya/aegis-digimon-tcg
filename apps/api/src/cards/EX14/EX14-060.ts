import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const deleteThenDiscard: Action[] = [
  {
    kind: "Delete",
    target: { filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestLevel" }, count: 1 },
  },
  {
    kind: "CostGatedBlock",
    effectTextPart:
      "Then, by trashing the bottom face-down card from under any of your Tamers, your opponent trashes 1 card in their hand or security stack.",
    optional: true,
    abortOnDecline: true,
    cost: { kind: "trashBottomFaceDownUnderTamer", controller: "mine", count: 1 },
    actions: [
      {
        kind: "Trash",
        chooser: "opponent",
        target: { filter: { controller: "opponent", zone: ["hand", "security"] }, count: 1 },
      },
    ],
  },
];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [{ keyword: "Execute" }, { keyword: "Blocker" }, { keyword: "Retaliation" }],
    },
    { trigger: "OnPlay", actions: deleteThenDiscard },
    { trigger: "WhenDigivolving", actions: deleteThenDiscard },
    { trigger: "OnDeletion", actions: deleteThenDiscard },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [
    { level: 5, traits: ["TERMINAL"], cost: 3, isAlternate: true },
    {
      namesExact: ["Peckmon"],
      controllerControls: { kind: ["Tamer"], traits: ["TERMINAL"], min: 1 },
      cost: 4,
      isAlternate: true,
    },
  ],
};
registerIrCard("EX14-060", compiled);
