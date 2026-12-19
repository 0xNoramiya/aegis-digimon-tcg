import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const millAndDelete: Action[] = [
  { kind: "TrashTopDeck", controller: "mine", amount: 3 },
  {
    kind: "Delete",
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], levelComparison: { op: "lte", value: 4 } },
      count: 1,
    },
    scaling: { per: 10, filter: { controller: "mine" }, unit: "trash", levelCeilingAdd: 1 },
  },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "OnPlay", actions: millAndDelete },
    { trigger: "WhenDigivolving", actions: millAndDelete },
    {
      trigger: "YourTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "onDiscardLibrary",
          sourceFilter: { controller: "mine" },
          actions: [
            {
              kind: "Digivolve",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              into: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Baalmon", "Beelzemon"], match: "name" }],
                },
                count: 1,
              },
              from: ["trash"],
              payCost: true,
              costDelta: -1,
              optional: true,
            },
          ],
        },
      ],
    },
    {
      trigger: "AllTurns",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          mode: "prevent",
          optional: true,
          sourceFilter: { isSelfRef: true, nameOrTrait: [{ tokens: ["Beelzemon"], match: "name" }] },
          cost: {
            kind: "return",
            target: { filter: { controller: "mine", zone: "trash" }, count: 3 },
            to: "deckBottom",
            orderReturnedCards: true,
          },
          actions: [],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-048", compiled);
