import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const recover: Action[] = [
  { kind: "TrashTopDeck", controller: "mine", amount: 2 },
  {
    kind: "Return",
    target: {
      filter: {
        controller: "mine",
        zone: "trash",
        colors: ["Purple"],
        nameOrTrait: [
          { tokens: ["Beelzemon"], match: "text" },
          { tokens: ["Evil", "Wizard", "Gluttony"], match: "trait" },
        ],
      },
      count: 1,
    },
    to: "hand",
    optional: true,
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Blocker" }] },
    { trigger: "WhenMoving", actions: recover },
    { trigger: "WhenDigivolving", actions: recover },
    {
      trigger: "WhenAttacking",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [{ kind: "TrashTopDeck", controller: "mine", amount: 2 }],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-043", compiled);
