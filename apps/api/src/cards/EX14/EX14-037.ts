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
            { tokens: ["Beelzemon"], match: "text" },
            { tokens: ["Evil", "Wizard", "Gluttony"], match: "trait" },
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
      actions: [{ kind: "TrashTopDeck", controller: "mine", amount: 2 }],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-037", compiled);
