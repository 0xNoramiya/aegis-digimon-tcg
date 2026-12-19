import { expect, it } from "vitest";
import { BotDifficulty } from "@aegis/shared/bot/BotDifficulty";
import { BotStyle } from "@aegis/shared/bot/BotStyle";
import { enumerateMainPhaseCandidates } from "#api/bot/candidates";
import { BotArm } from "#api/bot/experiment/BotArm";
import { createBotArmOptions } from "#api/bot/experiment/createBotArmOptions";
import { createLevelBotOptions } from "#api/bot/levels/createLevelBotOptions";
import { buildBotView } from "#api/bot/view";
import "#api/cards/index";
import { setupEngine, settle } from "#api/engine/testkit/harness";

function setupOpening({
  hasRookie,
  breedingCard = "P-176",
  memory = 2,
}: {
  hasRookie: boolean;
  breedingCard?: string;
  memory?: number;
}) {
  const seat = 0;
  const style = BotStyle.AGGRESSIVE.value;
  const hand = [
    { card: "EX13-072", as: "chronicle-kota" },
    { card: "BT7-090", as: "x-antibody-kota" },
    ...(hasRookie ? [{ card: "BT20-010", as: "ryudamon" }] : []),
    { card: "EX13-057", as: "grademon" },
    { card: "BT20-051", as: "raptordramon" },
    "EX13-060",
  ];
  const setup = setupEngine({
    0: { breeding: { card: breedingCard, as: "breeding" }, hand, deck: ["EX13-041"], security: 5 },
    1: { breeding: "EX13-011", deck: ["EX13-021"], security: 5 },
  });
  setup.state.memory = memory;
  setup.state.turnCount = 2;
  const deck = { mainDeck: hand.map((card) => (typeof card === "string" ? card : card.card)), eggDeck: ["P-176"] };
  const beginner = createLevelBotOptions({
    engine: setup.engine,
    seat,
    deck,
    seed: 1216728993,
    difficulty: BotDifficulty.BEGINNER.value,
    style,
  }).policy!;
  const certified = createBotArmOptions({
    arm: BotArm.CERTIFIED.value,
    engine: setup.engine,
    seat,
    deck,
    style,
    onFallback: () => {
      throw new Error("Unexpected fallback");
    },
  })!.policy!;
  return { setup, seat, beginner, certified };
}

it.each(["beginner", "certified"] as const)(
  "%s develops the egg before giving away the turn with an expensive Digimon",
  async (policyName) => {
    const opening = setupOpening({ hasRookie: true });
    const { setup, seat } = opening;
    const policy = opening[policyName];
    await setup.ready();
    const intent = await policy.chooseMainAction(buildBotView(setup.state, seat)!);
    expect(intent).toMatchObject({
      type: "digivolve",
      instanceId: setup.inst("ryudamon").instanceId,
      permanentId: setup.perm("breeding").permanentId,
      alternateRequirementIndex: 0,
    });
    expect(setup.engine.applyIntent(seat, intent)).toEqual({ ok: true });
    await settle(() => setup.perm("breeding").topCard.cardId === "BT20-010");
    expect(setup.state.memory).toBe(2);
    expect(setup.state.turnSeat).toBe(seat);
    expect(setup.state.players[seat]?.hand).toHaveLength(6);
    const followUpView = buildBotView(setup.state, seat)!;
    const raptordramonEvolution = {
      type: "digivolve",
      instanceId: setup.inst("raptordramon").instanceId,
      permanentId: setup.perm("breeding").permanentId,
      alternateRequirementIndex: 1,
    };
    expect(enumerateMainPhaseCandidates(followUpView)).toContainEqual(
      expect.objectContaining({ intent: raptordramonEvolution, cost: 2 }),
    );
    const followUp = await policy.chooseMainAction(followUpView);
    const expectedFollowUps = [
      raptordramonEvolution,
      ...(policyName === "beginner"
        ? [
            { type: "playCard", instanceId: setup.inst("chronicle-kota").instanceId },
            { type: "playCard", instanceId: setup.inst("x-antibody-kota").instanceId },
          ]
        : []),
    ];
    expect(expectedFollowUps).toContainEqual(followUp);
  },
);

it("can still play a substantial Digimon when the egg cannot be developed", async () => {
  const { setup, seat, certified } = setupOpening({ hasRookie: false });
  await setup.ready();
  const intent = await certified.chooseMainAction(buildBotView(setup.state, seat)!);
  expect(intent).toMatchObject({ type: "playCard", instanceId: setup.inst("grademon").instanceId });
});

it("can still play a substantial Digimon in response to an opposing board", async () => {
  const { setup, seat, certified } = setupOpening({ hasRookie: true });
  setup.putOnBoard(1, "BT1-009");
  await setup.ready();
  const intent = await certified.chooseMainAction(buildBotView(setup.state, seat)!);
  expect(intent).toMatchObject({ type: "playCard", instanceId: setup.inst("grademon").instanceId });
});

it("can still rebuild an empty battle area later in the match", async () => {
  const { setup, seat, certified } = setupOpening({ hasRookie: true });
  setup.state.turnCount = 6;
  await setup.ready();
  const intent = await certified.chooseMainAction(buildBotView(setup.state, seat)!);
  expect(intent).toMatchObject({ type: "playCard", instanceId: setup.inst("grademon").instanceId });
});

it("evolves in breeding for the cost of passing when the alternative gives away more memory", async () => {
  const { setup, seat, certified } = setupOpening({ hasRookie: false, breedingCard: "BT20-051", memory: 0 });
  await setup.ready();
  const intent = await certified.chooseMainAction(buildBotView(setup.state, seat)!);
  expect(intent).toMatchObject({
    type: "digivolve",
    instanceId: setup.inst("grademon").instanceId,
    permanentId: setup.perm("breeding").permanentId,
  });
  expect(setup.engine.applyIntent(seat, intent)).toEqual({ ok: true });
  await settle(() => setup.perm("breeding").topCard.cardId === "EX13-057");
  expect(setup.state.memory).toBe(-3);
});
