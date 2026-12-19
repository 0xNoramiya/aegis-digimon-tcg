import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Jamming" }] },
    {
      trigger: "WhenAttacking",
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
    { trigger: "Static", isInherited: true, actions: [], keywords: [{ keyword: "Jamming" }] },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 3, traits: ["TERMINAL"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-015", compiled);
