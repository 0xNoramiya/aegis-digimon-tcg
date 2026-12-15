import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const stripAndRestrict: Action[] = [
  {
    kind: "TrashDigivolution",
    scope: "acrossDigimon",
    amount: 1,
    scaling: { per: 1, unit: "cards", filter: { controller: "opponent", kind: ["Digimon"] } },
    target: { filter: { controller: "opponent", kind: ["Digimon"], digivolutionCards: "hasAny" }, count: "all" },
  },
  {
    kind: "Restrict",
    target: { filter: { controller: "opponent", kind: ["Digimon"], digivolutionCards: "none" }, count: 1 },
    restriction: "suspend",
    duration: "untilOpponentTurnEnd",
  },
];
export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenSecurityBattleEnded",
          once: true,
          actions: [
            {
              kind: "PlayWithoutCost",
              target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
              from: ["trash"],
              payCost: false,
            },
          ],
        },
      ],
    },
    { trigger: "OnPlay", actions: stripAndRestrict },
    { trigger: "WhenDigivolving", actions: stripAndRestrict },
    {
      trigger: "AllTurns",
      frequency: "OncePerTurn",
      isInherited: true,
      actions: [
        {
          kind: "SubTrigger",
          event: "whenPlayed",
          sourceFilter: { controller: "opponent", kind: ["Digimon"], byEffect: true },
          actions: [{ kind: "GainMemory", amount: 1 }],
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 3, traits: ["Sea Animal", "Crustacean"], cost: 2, isAlternate: true }],
};

registerIrCard("EX14-016", compiled);
