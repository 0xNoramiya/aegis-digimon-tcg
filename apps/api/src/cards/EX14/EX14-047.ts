import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const deleteOrMill: Action[] = [
  {
    kind: "Delete",
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], levelComparison: { op: "lte", value: 4 } },
      count: 1,
    },
  },
  { kind: "TrashTopDeck", controller: "both", amount: 2, condition: { kind: "ifThisEffectDidNotDelete" } },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenDigivolving", frequency: "OncePerTurn", sharedUseKey: "delete-or-mill", actions: deleteOrMill },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey: "delete-or-mill", actions: deleteOrMill },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "onDiscardLibrary",
          sourceFilter: { controller: "opponent" },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  playCostLte: 4,
                  nameOrTrait: [{ tokens: ["Evil", "Wrath"], match: "trait" }],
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
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      isInherited: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "onDiscardLibrary",
          sourceFilter: { controller: "opponent" },
          hostFilter: { nameOrTrait: [{ tokens: ["Creepymon"], match: "name" }] },
          actions: [
            { kind: "Unsuspend", target: { filter: { isSelfRef: true }, count: 1, isSelf: true }, optional: true },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-047", compiled);
