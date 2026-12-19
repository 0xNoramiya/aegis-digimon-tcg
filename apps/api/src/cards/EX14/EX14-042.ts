import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const mill: Action[] = [
  {
    kind: "TrashTopDeck",
    amount: 2,
    controller: "both",
    condition: { kind: "zoneCount", seat: "opponent", zone: "trash", op: "lte", value: 10 },
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenMoving", actions: mill },
    { trigger: "OnPlay", actions: mill },
    { trigger: "WhenDigivolving", actions: mill },
    {
      trigger: "Static",
      condition: { kind: "zoneCount", seat: "opponent", zone: "trash", op: "gte", value: 10 },
      actions: [],
      keywords: [{ keyword: "Guard" }],
    },
    {
      trigger: "WhenAttacking",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [{ kind: "TrashTopDeck", controller: "both", amount: 1 }],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-042", compiled);
