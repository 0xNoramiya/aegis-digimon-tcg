import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const stripAndLock: Action[] = [
  {
    kind: "TrashDigivolution",
    effectTextPart: "Trash any 2 digivolution cards of 1 of your opponent's Digimon.",
    target: { filter: { controller: "opponent", kind: ["Digimon"], digivolutionCards: "hasAny" }, count: 1 },
    amount: 2,
    choose: true,
  },
  {
    kind: "Restrict",
    effectTextPart:
      "Then, by trashing the bottom face-down card from under any of your Tamers, 1 of their Digimon with as many digivolution cards as this Digimon or fewer can't suspend until their turn ends.",
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], digivolutionCardsCompareToSource: "lte" },
      count: 1,
    },
    restriction: "suspend",
    duration: "untilOpponentTurnEnd",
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
    { trigger: "OnPlay", actions: stripAndLock },
    { trigger: "WhenDigivolving", actions: stripAndLock },
    { trigger: "WhenAttacking", actions: stripAndLock },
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
            { tokens: ["Gaomon", "Gaogamon"], match: "name" },
            { tokens: ["TERMINAL"], match: "trait" },
          ],
        },
      ],
    },
  ],
};

registerIrCard("EX14-017", compiled);
