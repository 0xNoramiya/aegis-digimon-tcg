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
            { tokens: ["Leviamon"], match: "text" },
            { tokens: ["Mollusk", "Crustacean", "Aquabeast", "Envy"], match: "trait" },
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
  digivolutionRequirement: [{ namesExact: ["Bukamon"], cost: 0, isAlternate: true }],
};

registerIrCard("EX14-014", compiled);
