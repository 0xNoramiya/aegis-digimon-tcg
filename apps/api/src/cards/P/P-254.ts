import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const sameColorMaloMyotismonOrArmageddemonText = {
  controller: "mine",
  sameColorAsLastDeleted: true,
  nameOrTrait: [{ tokens: ["MaloMyotismon", "Armageddemon"], match: "text" }],
} satisfies Filter;

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [
        {
          kind: "WaiveColorRequirement",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          condition: {
            kind: "youHave",
            filter: {
              controllerDefault: "mine",
              zone: ["battleArea", "breeding"],
              nameOrTrait: [{ tokens: ["Myotismon", "Diaboromon"], match: "text" }],
            },
            raw: "you have a card with [Myotismon] or [Diaboromon] in its text",
          },
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "Draw",
          effectTextPart: "[Main] ＜Draw 2＞ and trash 2 cards in your hand.",
          controller: "mine",
          amount: 2,
        },
        {
          kind: "Trash",
          effectTextPart: "[Main] ＜Draw 2＞ and trash 2 cards in your hand.",
          target: { filter: { controller: "mine", zone: "hand" }, count: 2 },
        },
        { kind: "PlaceInBattleAreaSelf", effectTextPart: "Then, place this card in the battle area." },
      ],
    },
    {
      trigger: "EndOfYourTurn",
      keywords: [{ keyword: "Delay", raw: "＜Delay＞" }],
      actions: [
        {
          kind: "CostGatedBlock",
          effectTextPart:
            "By deleting 1 of your [VenomMyotismon] or [Diaboromon], you may play or use 1 card with the same color as the deleted Digimon and [MaloMyotismon] or [Armageddemon] in its text from your trash without paying the cost.",
          cost: {
            kind: "deleteOwn",
            target: {
              filter: {
                controller: "mine",
                kind: ["Digimon"],
                nameOrTrait: [{ tokens: ["VenomMyotismon", "Diaboromon"], match: "nameExact" }],
              },
              count: 1,
            },
            raw: "By deleting 1 of your [VenomMyotismon] or [Diaboromon]",
          },
          optional: true,
          abortOnDecline: true,
          actions: [
            {
              kind: "Modal",
              choose: 1,
              labels: ["Play a card from the trash", "Use an Option from the trash"],
              options: [
                [
                  {
                    kind: "PlayWithoutCost",
                    target: {
                      filter: { ...sameColorMaloMyotismonOrArmageddemonText, kind: ["Digimon", "Tamer"] },
                      count: 1,
                      upTo: true,
                    },
                    from: ["trash"],
                    payCost: false,
                    optional: true,
                  },
                ],
                [
                  {
                    kind: "UseOptionWithoutCost",
                    filter: { ...sameColorMaloMyotismonOrArmageddemonText, kind: ["Option"] },
                    from: ["trash"],
                    payCost: false,
                    optional: true,
                  },
                ],
              ],
            },
          ],
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "Restrict",
          effectTextPart: "[Security] 1 of your opponent's Digimon can't attack for the turn.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
          restriction: "attack",
          duration: "forTheTurn",
        },
        { kind: "AddToHandSelf", effectTextPart: "Then, add this card to the hand." },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("P-254", compiled);
