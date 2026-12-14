import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const boostAndDelete: Action[] = [
  {
    kind: "ModifyDP",
    effectTextPart: "1 of your Digimon gets +3000 DP until the end of your opponent's turn.",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
    amount: 3000,
    duration: "untilOpponentTurnEnd",
  },
  {
    kind: "Delete",
    effectTextPart:
      "Then, by trashing the bottom face-down card from under any of your Tamers, delete 1 of your opponent's Digimon with as much DP as this Digimon or less.",
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], dp: { op: "lte", relativeToSource: true } },
      count: 1,
    },
    cost: {
      kind: "trashBottomFaceDownUnderTamer",
      controller: "mine",
      count: 1,
      raw: "by trashing the bottom face-down card from under any of your Tamers",
    },
    optional: true,
  },
];

export const compiled: CompiledCard = {
  effects: [
    { trigger: "OnPlay", actions: boostAndDelete },
    { trigger: "WhenDigivolving", actions: boostAndDelete },
    { trigger: "WhenAttacking", actions: boostAndDelete },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          mode: "prevent",
          optional: true,
          sourceFilter: { isSelfRef: true },
          cost: { kind: "trashBottomFaceDownUnderTamer", controller: "mine", count: 1 },
          actions: [],
        },
      ],
    },
    {
      trigger: "Static",
      isInherited: true,
      condition: { kind: "selfHasTrait", filter: { nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }] } },
      keywords: [{ keyword: "Guard" }],
      actions: [],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 4, traits: ["TERMINAL"], cost: 3, isAlternate: true }],
  assemblyRequirement: [
    {
      reduceCost: 2,
      materials: [
        {
          count: 1,
          levelMax: 4,
          nameOrTrait: [
            { tokens: ["Agumon", "Greymon"], match: "name" },
            { tokens: ["TERMINAL"], match: "trait" },
          ],
        },
      ],
    },
  ],
};
registerIrCard("EX14-011", compiled);
