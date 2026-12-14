import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";
const charge: Action[] = [
  {
    kind: "PlaceUnder",
    effectTextPart: "You may place the top card of your deck face down under this Tamer.",
    target: { filter: { controller: "mine" }, count: 1 },
    fromDeckTop: true,
    optional: true,
    faceDown: true,
    position: "bottom",
  },
  {
    kind: "GainMemory",
    amount: 1,
    condition: { kind: "opponentHas", filter: { controller: "opponent", kind: ["Digimon"] } },
  },
];
const terminal = {
  controller: "mine",
  kind: ["Digimon"],
  nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }],
} satisfies Filter;

export const compiled: CompiledCard = {
  effects: [
    { trigger: "StartOfYourMainPhase", actions: charge },
    { trigger: "OnPlay", actions: charge },
    {
      trigger: "YourTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenDigivolutionTrashed",
          sourceFilter: { controller: "mine", kind: ["Tamer"], isSelfRef: true, byEffect: true },
          hostFilter: { isSelfRef: true },
          actions: [
            {
              kind: "CostGatedBlock",
              optional: true,
              abortOnDecline: true,
              cost: { kind: "suspend", target: { filter: { isSelfRef: true }, count: 1, isSelf: true } },
              actions: [
                {
                  kind: "Digivolve",
                  target: { filter: terminal, count: 1 },
                  into: { filter: { ...terminal, zone: "hand" }, count: 1 },
                  from: ["hand"],
                  payCost: true,
                  costDelta: -2,
                  optional: true,
                },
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
        { kind: "PlayWithoutCost", target: { filter: { isSelfRef: true }, count: 1, isSelf: true }, payCost: false },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};
registerIrCard("EX14-066", compiled);
