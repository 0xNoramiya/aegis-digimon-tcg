import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { Target } from "@aegis/shared/effects/ir/filters/filter";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

const self: Target = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const recover: Action[] = [
  {
    kind: "CostGatedBlock",
    optional: true,
    abortOnDecline: true,
    cost: { kind: "suspend", target: self },
    actions: [
      {
        kind: "Return",
        to: "hand",
        target: {
          filter: {
            controller: "mine",
            zone: "trash",
            nameOrTrait: [
              { tokens: ["Ravemon"], match: "text" },
              { tokens: ["Mysterious Bird", "TERMINAL"], match: "trait" },
            ],
          },
          count: 1,
        },
      },
    ],
  },
];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "StartOfYourMainPhase",
      actions: [
        {
          kind: "PlaceUnder",
          effectTextPart:
            "You may place the top card of your deck face down under any of your [TERMINAL] trait Tamers.",
          target: { filter: { controller: "mine" }, count: 1 },
          underFilter: {
            controller: "mine",
            kind: ["Tamer"],
            nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }],
          },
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
      ],
    },
    {
      trigger: "AllTurns",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenHandTrashed",
          fireCondition: { kind: "triggerHandTrashedSeat", seat: "opponent" },
          actions: recover,
        },
        {
          kind: "SubTrigger",
          event: "whenDigivolutionTrashed",
          sourceFilter: { controller: "mine", kind: ["Tamer"], isSelfRef: true, byEffect: true },
          hostFilter: { isSelfRef: true },
          actions: recover,
        },
      ],
    },
    {
      trigger: "Security",
      isSecurity: true,
      actions: [{ kind: "PlayWithoutCost", target: self, payCost: false }],
    },
  ],
  coverage: "full",
  residual: [],
};
registerIrCard("EX14-072", compiled);
