import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "WhenAttacking",
      frequency: "OncePerTurn",
      isInherited: true,
      actions: [
        { kind: "TrashTopDeck", controller: "mine", amount: 1 },
        {
          kind: "ModifyDP",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          amount: 1000,
          duration: "forTheTurn",
          scaling: { per: 5, unit: "trash", filter: { controller: "mine" } },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-008", compiled);
