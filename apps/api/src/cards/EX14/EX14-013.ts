import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "OnPlay",
      actions: [
        {
          kind: "RevealAdd",
          revealCount: 3,
          add: [
            {
              effectTextPart: "Add 1 card with the [TWIN] trait",
              filter: { controllerDefault: "mine", nameOrTrait: [{ tokens: ["TWIN"], match: "trait" }] },
              count: 1,
              to: "hand",
            },
            {
              effectTextPart: "and 1 card with the [TERMINAL] trait among them to the hand.",
              filter: { controllerDefault: "mine", nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }] },
              count: 1,
              to: "hand",
            },
          ],
          rest: "deckBottom",
        },
      ],
    },
    {
      trigger: "WhenAttacking",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Draw",
          controller: "mine",
          amount: 1,
          condition: {
            kind: "zoneCount",
            seat: "mine",
            zone: "hand",
            op: "lte",
            value: 7,
            raw: "your hand has 7 or fewer cards",
          },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 2, traits: ["TERMINAL"], cost: 0, isAlternate: true }],
};

registerIrCard("EX14-013", compiled);
