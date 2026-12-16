import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const deleteLevelThree: Action[] = [
  {
    kind: "Delete",
    target: { filter: { controller: "opponent", kind: ["Digimon"], levels: [3] }, count: 1 },
  },
];

export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenDigivolving", frequency: "OncePerTurn", sharedUseKey: "delete-level-3", actions: deleteLevelThree },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey: "delete-level-3", actions: deleteLevelThree },
    {
      trigger: "Main",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "CostGatedBlock",
          optional: true,
          abortOnDecline: true,
          cost: {
            kind: "trashBottomFaceDownUnderTamer",
            controller: "mine",
            count: 2,
            raw: "By trashing 2 bottom face-down cards from under any of your Tamers",
          },
          actions: [
            {
              kind: "Digivolve",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              into: {
                filter: {
                  controller: "mine",
                  zone: "trash",
                  kind: ["Digimon"],
                  nameOrTrait: [{ tokens: ["Mysterious Bird", "TERMINAL"], match: "trait" }],
                },
                count: 1,
              },
              from: ["trash"],
              payCost: true,
              costDelta: -2,
              optional: true,
            },
          ],
        },
      ],
    },
    { trigger: "Static", isInherited: true, actions: [], keywords: [{ keyword: "Retaliation" }] },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 3, traits: ["TERMINAL"], cost: 2, isAlternate: true }],
};
registerIrCard("EX14-046", compiled);
