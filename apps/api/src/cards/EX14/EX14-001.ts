import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "WhenAttacking",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon", "Tamer"],
              nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }],
            },
            count: 1,
            upTo: true,
          },
          from: ["hand"],
          payCost: true,
          reduceCostBy: 2,
          optional: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-001", compiled);
