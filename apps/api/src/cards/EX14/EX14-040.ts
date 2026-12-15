import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const search: Action[] = [
  {
    kind: "RevealAdd",
    revealCount: 3,
    add: [
      {
        filter: {
          controllerDefault: "mine",
          nameOrTrait: [
            { tokens: ["Creepymon"], match: "text" },
            { tokens: ["Evil", "Fallen Angel", "Wrath"], match: "trait" },
          ],
        },
        count: 1,
        to: "hand",
      },
    ],
    rest: "deckBottom",
  },
  { kind: "Trash", target: { filter: { controller: "mine", zone: "hand" }, count: 1 } },
];
export const compiled: CompiledCard = {
  effects: [
    { trigger: "WhenMoving", actions: search },
    { trigger: "OnPlay", actions: search },
    {
      trigger: "WhenAttacking",
      isInherited: true,
      frequency: "OncePerTurn",
      actions: [{ kind: "TrashTopDeck", controller: "both", amount: 1 }],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-040", compiled);
