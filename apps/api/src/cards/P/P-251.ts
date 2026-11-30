import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const xrosHeartTrait = [{ tokens: ["Xros Heart"], match: "trait" as const }];

const xrosHeartTamer = { controller: "mine", kind: ["Tamer"], nameOrTrait: xrosHeartTrait } satisfies Filter;

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [
        { keyword: "Raid", raw: "＜Raid＞" },
        { keyword: "Armor Purge", raw: "＜Armor Purge＞" },
      ],
    },
    {
      trigger: "Rule",
      actions: [
        {
          kind: "GrantStatic",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          grant: "trait",
          tokens: ["Xros Heart"],
        },
      ],
    },
    {
      trigger: "WhenDigivolving",
      actions: [
        {
          kind: "PlayWithoutCost",
          effectTextPart:
            "[When Digivolving] You may play 1 [Xros Heart] trait Tamer card from your hand without paying the cost.",
          target: { filter: xrosHeartTamer, count: 1, upTo: true },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
        {
          kind: "GainKeyword",
          effectTextPart:
            "Then, if [OmniShoutmon] or [X Antibody] is in this Digimon's digivolution cards, by attacking with this Digimon, this Digimon gains ＜Piercing＞ and ＜Security A. +1＞ for the turn.",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          keyword: { keyword: "Piercing", raw: "＜Piercing＞" },
          keywords: [
            { keyword: "Piercing", raw: "＜Piercing＞" },
            { keyword: "SecurityAttack", amount: 1, raw: "＜Security A. +1＞" },
          ],
          duration: "forTheTurn",
          cost: { kind: "attack", raw: "by attacking with this Digimon" },
          optional: true,
          condition: {
            kind: "selfDigivolutionStackHasTrait",
            filter: {
              nameOrTrait: [
                { tokens: ["OmniShoutmon"], match: "nameExact" },
                { tokens: ["X Antibody"], match: "nameExact" },
              ],
            },
            raw: "[OmniShoutmon] or [X Antibody] is in this Digimon's digivolution cards",
          },
        },
      ],
    },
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
              nameOrTrait: xrosHeartTrait,
            },
            raw: "you have a card with the [Xros Heart] trait",
          },
        },
      ],
    },
    {
      trigger: "Main",
      actions: [
        {
          kind: "Delete",
          effectTextPart: "[Main] Delete 1 of your opponent's Digimon with the highest DP.",
          target: { filter: { controller: "opponent", kind: ["Digimon"], superlative: "highestDP" }, count: 1 },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [
    { namesExact: ["OmniShoutmon"], cost: 1, isAlternate: true },
    { level: 4, traits: ["Xros Heart"], cost: 4, isAlternate: true },
  ],
};

registerIrCard("P-251", compiled);
