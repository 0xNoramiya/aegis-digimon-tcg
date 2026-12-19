import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const playOpponent: Action[] = [
  {
    kind: "PlayWithoutCost",
    target: {
      filter: {
        controller: "opponent",
        kind: ["Digimon"],
        levelComparison: { op: "lte", value: 4 },
        hostFilter: { controller: "opponent", kind: ["Digimon"] },
      },
      count: 1,
    },
    from: ["trash", "digivolutionCards"],
    payCost: false,
    optional: true,
    suppressOnPlayEffects: true,
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenDigivolving", frequency: "OncePerTurn", sharedUseKey: "play-opponent", actions: playOpponent },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey: "play-opponent", actions: playOpponent },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenPlayed",
          sourceFilter: { controller: "opponent", kind: ["Digimon"], byEffect: true },
          actions: [
            {
              kind: "Digivolve",
              condition: {
                kind: "boardCountCompare",
                left: "opponent",
                op: "gte",
                right: "mine",
                filter: { kind: ["Digimon", "Tamer"] },
              },
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              into: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Leviamon"], match: "name" }],
                },
                count: 1,
              },
              from: ["trash"],
              payCost: false,
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "YourTurn",
      isInherited: true,
      condition: {
        kind: "selfHasTrait",
        filter: {
          nameOrTrait: [
            { tokens: ["Leviamon"], match: "name" },
            { tokens: ["Envy"], match: "trait" },
          ],
        },
      },
      actions: [
        {
          kind: "GainKeyword",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          keyword: { keyword: "Execute" },
          duration: "permanent",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 4, traits: ["Mollusk", "Envy"], cost: 3, isAlternate: true }],
};

registerIrCard("EX14-018", compiled);
