import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const reduceDP: Action = {
  kind: "ModifyDP",
  target: { filter: { controller: "opponent", kind: ["Digimon"], zone: ["battleArea", "breeding"] }, count: 1 },
  amount: -15000,
  duration: "untilOpponentTurnEnd",
};

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [{ keyword: "Rush" }, { keyword: "Piercing" }, { keyword: "Execute" }],
    },
    { trigger: "OnPlay", actions: [reduceDP] },
    { trigger: "WhenDigivolving", actions: [reduceDP] },
    {
      trigger: "OnDeletion",
      actions: [
        { kind: "Hatch", optional: true },
        {
          kind: "Digivolve",
          target: { filter: { controller: "mine", kind: ["Digimon"], zone: "breeding" }, count: 1 },
          into: {
            controllerDefault: "mine",
            kind: ["Digimon"],
            nameOrTrait: [
              { tokens: ["Agumon", "Greymon"], match: "name" },
              { tokens: ["DATA SQUAD"], match: "trait" },
            ],
          },
          from: ["hand"],
          payCost: false,
          optional: true,
        },
      ],
    },
  ],
  digivolutionRequirement: [{ level: 6, traits: ["DATA SQUAD"], cost: 5, isAlternate: true }],
  assemblyRequirement: [
    {
      reduceCost: 6,
      materials: [
        { namesExact: ["ShineGreymon"], count: 1 },
        { namesExact: ["RizeGreymon"], count: 1 },
        { namesExact: ["GeoGreymon"], count: 1 },
        { namesExact: ["Agumon"], count: 1 },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-076", compiled);
