import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const unsuspendAndLock: Action[] = [
  {
    kind: "Unsuspend",
    effectTextPart: "1 of your Digimon may unsuspend.",
    target: { filter: { controller: "mine", kind: ["Digimon"] }, count: 1 },
    optional: true,
  },
  {
    kind: "Restrict",
    effectTextPart:
      "Then, by trashing the bottom face-down card from under any of your Tamers, 1 of your opponent's Digimon or Tamers can't suspend until their turn ends.",
    target: { filter: { controller: "opponent", kind: ["Digimon", "Tamer"] }, count: 1 },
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
const useSelf: Action = {
  kind: "UseOptionWithoutCost",
  effectTextPart: "You may use this card without paying the cost.",
  filter: { isSelfRef: true },
  target: { filter: { isSelfRef: true }, count: 1 },
  from: ["trash", "security"],
  payCost: false,
  optional: true,
};

export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Alliance" }, { keyword: "Blocker" }] },
    {
      trigger: "Static",
      actions: [
        {
          kind: "WaiveColorRequirement",
          condition: {
            kind: "youHave",
            filter: {
              controller: "mine",
              zone: ["battleArea", "breeding"],
              nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }],
            },
          },
        },
      ],
    },
    {
      trigger: "WhenDigivolving",
      frequency: "OncePerTurn",
      sharedUseKey: "unsuspend-lock",
      actions: unsuspendAndLock,
    },
    { trigger: "WhenAttacking", frequency: "OncePerTurn", sharedUseKey: "unsuspend-lock", actions: unsuspendAndLock },
    { trigger: "OnDeletion", actions: [useSelf] },
    { trigger: "Security", isSecurity: true, actions: [useSelf] },
    {
      trigger: "Main",
      actions: [
        {
          kind: "TrashDigivolution",
          effectTextPart: "Trash all digivolution cards of 1 of your opponent's Digimon.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
          amount: "all",
        },
        {
          kind: "Return",
          effectTextPart:
            "Then, return 1 of their Digimon with the fewest digivolution cards to the bottom of the deck.",
          target: {
            filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestDigivolutionCards" },
            count: 1,
          },
          to: "deckBottom",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 5, traits: ["TERMINAL"], cost: 3, isAlternate: true }],
};

registerIrCard("EX14-019", compiled);
