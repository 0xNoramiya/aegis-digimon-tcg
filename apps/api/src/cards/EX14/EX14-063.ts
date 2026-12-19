import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  digivolutionRequirement: [{ levelMax: 5, traits: ["TERMINAL"], cost: 2, isAlternate: true }],
  baseGrantedDigivolve: [
    {
      target: { traits: ["TERMINAL"], levelMin: 3 },
      cost: "ignoreLevel",
      ignoreRequirements: false,
      allTurns: true,
    },
  ],
  effects: [
    {
      trigger: "EndOfAllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Digivolve",
          target: { filter: { isSelfRef: true }, isSelf: true, count: 1 },
          into: {
            filter: { controller: "mine", kind: ["Digimon"], nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }] },
            count: 1,
          },
          from: ["hand", "trash"],
          payCost: false,
          optional: true,
          cost: {
            kind: "return",
            to: "deckBottom",
            orderReturnedCards: true,
            target: { filter: { controller: "mine", zone: ["trash"] }, count: 10 },
            raw: "By returning 10 cards from your trash to the bottom of the deck",
          },
        },
      ],
    },
    {
      trigger: "AllTurns",
      isInherited: true,
      actions: [
        {
          kind: "RestrictDigivolveInto",
          target: { filter: { isSelfRef: true }, isSelf: true, count: 1 },
          into: { excludeNameOrTrait: [{ tokens: ["Burpmon"], match: "nameExact" }] },
          duration: "permanent",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-063", compiled);
