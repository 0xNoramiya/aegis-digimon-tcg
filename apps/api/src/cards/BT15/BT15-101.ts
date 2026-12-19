import type { CompiledCard } from "@aegis/shared";
import { registerIrCard } from "../../engine/effects/interpreter.js";

const compiled: CompiledCard = {
  effects: [
    {
      trigger: "Static",
      actions: [],
      keywords: [{ keyword: "Evade", raw: "＜Evade＞" }],
    },
    {
      trigger: "WhenDigivolving",
      actions: [
        {
          kind: "Restrict",
          target: {
            filter: {
              controller: "opponent",
              kind: ["Digimon", "Tamer"],
            },
            count: 3,
          },
          restriction: "suspend",
          duration: "untilOpponentTurnEnd",
        },
      ],
    },
    {
      trigger: "AllTurns",
      actions: [
        {
          kind: "SubTrigger",
          event: "whenSuspended",
          actions: [
            {
              kind: "Unsuspend",
              target: {
                filter: {
                  isSelfRef: true,
                },
                count: 1,
                isSelf: true,
              },
              optional: true,
            },
          ],
        },
      ],
      frequency: "OncePerTurn",
    },
  ],
  coverage: "full",
  residual: [],
  digivolutionRequirement: [
    { level: 5, names: ["Garurumon"], cost: 4, isAlternate: true },
    {
      namesExact: ["Gabumon"],
      cost: 4,
      isAlternate: true,
      sourceZones: ["hand"],
      battleAreaOnly: true,
      controllerControls: { kind: ["Tamer"], names: ["Matt Ishida"], min: 1 },
      opponentDigimonDpMin: 10000,
    },
  ],
};

registerIrCard("BT15-101", compiled);
export { compiled };
