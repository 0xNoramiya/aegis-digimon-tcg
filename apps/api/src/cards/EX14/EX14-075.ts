import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import type { Filter, Target } from "@aegis/shared/effects/ir/filters/filter";
import { registerIrCard } from "#api/engine/effects/interpreter";

const self: Target = { filter: { isSelfRef: true }, count: 1, isSelf: true };
const terminal: Filter["nameOrTrait"] = [{ tokens: ["TERMINAL"], match: "trait" }];

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "StartOfYourTurn",
      actions: [{ kind: "SetMemory", value: 3, condition: { kind: "memoryAtMost", value: 2, controller: "mine" } }],
    },
    {
      trigger: "YourTurn",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenPlayed",
          sourceFilter: { controller: "mine", excludeSelf: true, kind: ["Digimon", "Tamer"], nameOrTrait: terminal },
          actions: [
            {
              kind: "PlayWithoutCost",
              target: {
                filter: { controller: "mine", kind: ["Digimon", "Option"], nameOrTrait: terminal },
                count: 1,
              },
              from: ["hand"],
              chooseDualMode: true,
              payCost: true,
              reduceCostByScaling: {
                per: 1,
                unit: "colors",
                filter: { controller: "mine", kind: ["Digimon", "Tamer"], nameOrTrait: terminal },
              },
              cost: { kind: "suspend", optional: true, target: self, raw: "by suspending this Tamer" },
              optional: true,
              abortOnDecline: true,
            },
          ],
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

registerIrCard("EX14-075", compiled);
