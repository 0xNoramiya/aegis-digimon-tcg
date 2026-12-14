import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const revealed: Filter = {
  controllerDefault: "mine",
  nameOrTrait: [{ tokens: ["TERMINAL", "NEXT"], match: "trait" }],
};
const reveal: Action = {
  kind: "RevealAdd",
  revealCount: 3,
  add: [
    { filter: revealed, count: 1, to: "hand", effectTextPart: "add 1 [TERMINAL] or [NEXT] trait card to the hand" },
    {
      filter: revealed,
      count: 1,
      to: "underTamer",
      faceDown: true,
      requiresMinRevealed: 2,
      underFilter: { controller: "mine", kind: ["Tamer"], nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }] },
      effectTextPart: "place 1 such card face down under any of your [TERMINAL] trait Tamers.",
    },
  ],
  rest: "deckBottom",
};

export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenMoving", actions: [reveal] },
    { trigger: "OnPlay", actions: [reveal] },
    {
      trigger: "YourTurn",
      isInherited: true,
      actions: [
        {
          kind: "ModifyDP",
          amount: 2000,
          duration: "permanent",
          target: { filter: { isSelfRef: true }, count: 1, isSelf: true },
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [{ level: 2, traits: ["TERMINAL"], cost: 0, isAlternate: true }],
};

registerIrCard("EX14-009", compiled);
