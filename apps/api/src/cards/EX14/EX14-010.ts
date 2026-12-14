import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Raid" }] },
    {
      trigger: "WhenDigivolving",
      actions: [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: {
              controller: "mine",
              kind: ["Tamer"],
              nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }],
              excludeSameNameAsOwnTamers: true,
            },
            count: 1,
            upTo: true,
          },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
      ],
    },
    { trigger: "Static", isInherited: true, actions: [], keywords: [{ keyword: "Raid" }] },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 3, traits: ["TERMINAL"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-010", compiled);
