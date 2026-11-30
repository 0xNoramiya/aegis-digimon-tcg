import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [
        { keyword: "Barrier", raw: "＜Barrier＞" },
        { keyword: "Decode", raw: "＜Decode (Lv.5 or lower w/[Agumon]/[Greymon] in name)＞" },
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
                  nameOrTrait: [{ tokens: ["Agumon", "Greymon"], match: "name" }],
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
    {
      trigger: "WhenDigivolving",
      actions: [
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "[When Digivolving] You may play 1 yellow or red Tamer card from your hand without paying the cost.",
          target: { filter: { controller: "mine", kind: ["Tamer"], colors: ["Yellow", "Red"] }, count: 1, upTo: true },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
        {
          kind: "ActivateMain",
          effectTextPart:
            "Then, if [RizeGreymon] or [X Antibody] is in this Digimon's digivolution cards, you may activate 1 [Main] effect on this card's Option side.",
          optional: true,
          condition: {
            kind: "selfDigivolutionStackHasTrait",
            filter: {
              nameOrTrait: [
                { tokens: ["RizeGreymon"], match: "nameExact" },
                { tokens: ["X Antibody"], match: "nameExact" },
              ],
            },
            raw: "[RizeGreymon] or [X Antibody] is in this Digimon's digivolution cards",
          },
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "ModifyDP",
          effectTextPart: "[Main] 1 of your opponent's Digimon gets -12000 DP for the turn.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
          amount: -12000,
          duration: "forTheTurn",
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ namesExact: ["RizeGreymon"], cost: 1, isAlternate: true }],
};

registerIrCard("P-253", compiled);
