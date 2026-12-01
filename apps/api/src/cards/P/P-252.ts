import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "StartOfYourMainPhase",
      condition: {
        kind: "youHave",
        filter: {
          controllerDefault: "mine",
          zone: "battleArea",
          kind: ["Tamer"],
          nameOrTrait: [
            { tokens: ["Ice-Snow"], match: "text" },
            { tokens: ["ALYSION"], match: "trait" },
          ],
        },
        raw: "you have a Tamer with [Ice-Snow] in its text or the [ALYSION] trait",
      },
      actions: [
        {
          kind: "TrashDigivolution",
          effectTextPart:
            "[Start of Your Main Phase] If you have a Tamer with [Ice-Snow] in its text or the [ALYSION] trait, trash the bottom 2 digivolution cards of 1 of your opponent's Digimon.",
          target: { filter: { controller: "opponent", kind: ["Digimon"] }, count: 1 },
          amount: 2,
          fromTop: false,
        },
        {
          kind: "GainMemory",
          effectTextPart: "Then, if they have no Digimon with digivolution cards, gain 1 memory.",
          amount: 1,
          condition: {
            kind: "opponentHasNone",
            filter: { digivolutionCards: "hasAny", controllerDefault: "opponent", kind: ["Digimon"] },
            raw: "they have no Digimon with digivolution cards",
          },
        },
      ],
    },
    {
      trigger: "Rule",
      actions: [
        {
          kind: "GrantStatic",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
          grant: "trait",
          tokens: ["Ice-Snow"],
        },
      ],
    },
    {
      trigger: "WhenAttacking",
      isInherited: true,
      actions: [
        {
          kind: "RedirectAttack",
          effectTextPart:
            "If this Digimon has the [Ice-Snow] trait, you may change the attack target to 1 of your opponent's unsuspended Digimon with the fewest digivolution cards.",
          target: {
            filter: {
              controller: "opponent",
              kind: ["Digimon"],
              unsuspended: true,
              superlative: "lowestDigivolutionCards",
            },
            count: 1,
          },
          optional: true,
          condition: {
            kind: "selfHasTrait",
            filter: { nameOrTrait: [{ tokens: ["Ice-Snow"], match: "trait" }] },
            raw: "this Digimon has the [Ice-Snow] trait",
          },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("P-252", compiled);
