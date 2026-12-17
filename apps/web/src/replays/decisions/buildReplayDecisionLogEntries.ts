import type { MatchReplay } from "@aegis/shared/replays";
import { replayDecisionSeat } from "@aegis/shared/replays/replayDecisionSeat";
import type { LogEntry } from "@/game/log/LogEntry";
import type { Translate } from "@/i18n/translationTypes";
import { describeReplayDecision } from "@/replays/decisions/describeReplayDecision";

type Params = {
  replay: MatchReplay;
  through: number;
  getCardName: (cardId: string) => string;
  t: Translate;
};

export function buildReplayDecisionLogEntries({ replay, through, getCardName, t }: Params): LogEntry[] {
  const entries: LogEntry[] = [];
  let lastSeq = 0;
  replay.frames.slice(0, through + 1).forEach((frame, index) => {
    const states = [replay.frames[Math.max(0, index - 1)]!.state, frame.state];
    frame.decisions?.forEach((decision, position) => {
      const seat = replayDecisionSeat(decision);
      const { question, answer, cardIds, list } = describeReplayDecision({ decision, states, getCardName, t });
      entries.push({
        id: `decision-${index}-${position}`,
        seq: lastSeq + (position + 1) / 100,
        turnCount: frame.state.turnCount,
        turnSeat: frame.state.turnSeat,
        phase: frame.state.phase,
        actorSeat: seat,
        kind: seat === replay.viewerSeat ? "you" : "opp",
        text: t("replay.decision.logLine", { name: replay.players[seat] ?? "", question, answer }).trim(),
        cardIds,
        ...(list ? { list } : {}),
      });
    });
    for (const event of frame.events) lastSeq = Math.max(lastSeq, event.seq);
  });
  return entries;
}
