import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const folderTraits = [{ tokens: ["NSp", "DS", "NSo", "WG", "ME", "VB"], match: "trait" as const }];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [
        {
          kind: "WaiveColorRequirement",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          condition: {
            kind: "youHaveNone",
            filter: {
              controllerDefault: "mine",
              zone: "security",
              faceUp: true,
              nameOrTrait: [{ tokens: ["Folder Continent"], match: "nameExact" }],
            },
            raw: "you have no face-up [Folder Continent] security cards",
          },
        },
      ],
    },
    {
      trigger: "AllTurns",
      isSecurity: true,
      actions: [
        {
          kind: "ModifyDP",
          target: {
            filter: { controller: "mine", kind: ["Digimon"], levelComparison: { op: "gte", value: 3 } },
            count: "all",
          },
          amount: 2000,
          duration: "permanent",
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "SecurityManipulation",
          effectTextPart: "[Main] Add your top security card to the hand",
          op: "toHand",
          controller: "mine",
          amount: 1,
          toTop: true,
        },
        {
          kind: "SecurityManipulation",
          effectTextPart: "and place this card face up as the top security card.",
          op: "placeAsSecurity",
          controller: "mine",
          toTop: true,
          faceUp: true,
        },
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "Then, if it's your turn, you may play 1 [NSp], [DS], [NSo], [WG], [ME] or [VB] trait card from your hand with the play cost reduced by 3.",
          target: {
            filter: { controller: "mine", kind: ["Digimon", "Tamer"], nameOrTrait: folderTraits },
            count: 1,
            upTo: true,
          },
          from: ["hand"],
          payCost: true,
          reduceCostBy: 3,
          optional: true,
          condition: { kind: "isYourTurn", raw: "it's your turn" },
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "[Security] You may play 1 play cost 5 or lower card with the [NSp], [DS], [NSo], [WG], [ME] or [VB] trait from your hand or trash without paying the cost.",
          target: {
            filter: { controller: "mine", kind: ["Digimon", "Tamer"], playCostLte: 5, nameOrTrait: folderTraits },
            count: 1,
            upTo: true,
          },
          from: ["hand", "trash"],
          payCost: false,
          optional: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("P-256", compiled);
