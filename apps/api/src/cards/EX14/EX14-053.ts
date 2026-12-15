import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const deleteOrMill: Action[] = [
  {
    kind: "Delete",
    target: { filter: { controller: "opponent", kind: ["Digimon"], superlative: "lowestDP" }, count: "all" },
  },
  { kind: "TrashTopDeck", controller: "opponent", amount: 2, condition: { kind: "ifThisEffectDidNotDelete" } },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "Static", actions: [], keywords: [{ keyword: "Raid" }, { keyword: "Piercing" }, { keyword: "Engage" }] },
    { trigger: "OnPlay", actions: deleteOrMill },
    { trigger: "WhenDigivolving", actions: deleteOrMill },
    { trigger: "WhenAttacking", actions: deleteOrMill },
    {
      trigger: "YourTurn",
      condition: { kind: "zoneCount", seat: "opponent", zone: "trash", op: "gte", value: 10 },
      actions: [
        {
          kind: "ModifyDP",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          amount: 5000,
          duration: "permanent",
        },
        {
          kind: "GainKeyword",
          keyword: { keyword: "SecurityAttack", amount: 1 },
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          duration: "permanent",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 5, traits: ["Fallen Angel", "Wrath"], cost: 3, isAlternate: true }],
  assemblyRequirement: [{ materials: [{ traits: ["Wrath"], count: 3, differentLevels: true }], reduceCost: 5 }],
};

registerIrCard("EX14-053", compiled);
