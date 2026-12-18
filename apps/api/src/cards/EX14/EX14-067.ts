import type { Action } from "@aegis/shared/effects/ir/actions/action";
import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Filter } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const terminalTrait = { nameOrTrait: [{ tokens: ["TERMINAL"], match: "trait" }] } satisfies Filter;
const terminalDigimon = { controller: "mine", kind: ["Digimon"], ...terminalTrait } satisfies Filter;
const stockAndDraw: Action = {
  kind: "CostGatedBlock",
  cost: {
    kind: "place",
    target: { filter: { controller: "mine", zone: "hand", ...terminalTrait }, count: 1 },
    underFilter: { isSelfRef: true },
    host: "self",
    destination: "digivolutionStack",
    position: "bottom",
    faceDown: true,
  },
  optional: true,
  abortOnDecline: true,
  actions: [{ kind: "Draw", controller: "mine", amount: 1 }],
};

export const compiled: CompiledCard = {
  effects: [
    { trigger: "StartOfYourMainPhase", actions: [stockAndDraw] },
    { trigger: "OnPlay", actions: [stockAndDraw] },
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
                  target: { filter: terminalDigimon, count: 1 },
                  into: { filter: { ...terminalDigimon, zone: "hand" }, count: 1 },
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

registerIrCard("EX14-067", compiled);
