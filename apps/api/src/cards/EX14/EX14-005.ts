import type { CompiledCard } from "@aegis/shared/effects/ir/card";
import { registerIrCard } from "#api/engine/effects/interpreter";

export const compiled: CompiledCard = {
  effects: [
    {
      trigger: "OnDeletion",
      isInherited: true,
      condition: { kind: "zoneCount", seat: "opponent", zone: "trash", op: "gte", value: 10 },
      actions: [
        {
          kind: "PlayWithoutCost",
          target: {
            filter: {
              controller: "mine",
              kind: ["Digimon", "Tamer"],
              playCostLte: 4,
              nameOrTrait: [{ tokens: ["Evil", "Wrath"], match: "trait" }],
            },
            count: 1,
          },
          from: ["trash"],
          payCost: false,
          optional: true,
        },
      ],
    },
  ],
  coverage: "full",
  residual: [],
};

registerIrCard("EX14-005", compiled);
