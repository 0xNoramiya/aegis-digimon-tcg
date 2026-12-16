import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const playBirdFromTrash: Action = {
  kind: "PlayWithoutCost",
  target: {
    filter: {
      controller: "mine",
      zone: "trash",
      kind: ["Digimon", "Tamer"],
      playCostLte: 5,
      nameOrTrait: [
        { tokens: ["Avian", "Bird"], match: "traitContains" },
        { tokens: ["TERMINAL"], match: "trait" },
      ],
    },
    count: 1,
  },
  from: ["trash"],
  payCost: false,
  optional: true,
};

export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Blocker" }, { keyword: "Retaliation" }] },
    { trigger: "OnDeletion", actions: [playBirdFromTrash] },
    { trigger: "OnDeletion", isInherited: true, actions: [playBirdFromTrash] },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 4, traits: ["TERMINAL"], cost: 3, isAlternate: true }],
};
registerIrCard("EX14-050", compiled);
