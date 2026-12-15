import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const deleteByStackSize: Action[] = [
  {
    kind: "Delete",
    condition: {
      kind: "boardCountCompare",
      left: "opponent",
      op: "gte",
      right: "mine",
      filter: { kind: ["Digimon", "Tamer"] },
    },
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestDigivolutionCards" },
      count: "all",
    },
  },
  {
    kind: "Delete",
    target: {
      filter: { controller: "opponent", kind: ["Digimon"], superlative: "highestDigivolutionCards" },
      count: 1,
    },
  },
];
export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [
        { keyword: "SecurityAttack", amount: 1 },
        { keyword: "Decode", raw: "＜Decode (Lv.5 or lower w/[Envy] trait)＞" },
      ],
    },
    {
      trigger: "AllTurns",
      actions: [
        {
          kind: "Replacement",
          event: "wouldLeavePlay",
          leaveCause: "otherThanBattle",
          sourceFilter: { isSelfRef: true },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: {
                  controller: "mine",
                  kind: ["Digimon"],
                  hostFilter: { isSelfRef: true },
                  levelComparison: { op: "lte", value: 5 },
                  nameOrTrait: [{ tokens: ["Envy"], match: "trait" }],
                },
                count: 1,
              },
              from: ["digivolutionCards"],
              payCost: false,
              playedByDecode: true,
              optional: true,
            },
          ],
        },
      ],
    },
    { trigger: "OnPlay", actions: deleteByStackSize },
    { trigger: "WhenDigivolving", actions: deleteByStackSize },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "onDeletionOf",
          sourceFilter: { controller: "opponent", kind: ["Digimon"] },
          actions: [
            {
              kind: "GainKeyword",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              keyword: { keyword: "Rush" },
              duration: "untilYourTurnEnd",
            },
            {
              kind: "GainKeyword",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              keyword: { keyword: "Piercing" },
              duration: "untilYourTurnEnd",
            },
            {
              kind: "ModifyDP",
              amount: 3000,
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              duration: "untilYourTurnEnd",
            },
          ],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 5, traits: ["Aquabeast", "Aquatic", "Envy"], cost: 4, isAlternate: true }],
  assemblyRequirement: [{ materials: [{ traits: ["Envy"], count: 3, differentLevels: true }], reduceCost: 5 }],
};

registerIrCard("EX14-058", compiled);
