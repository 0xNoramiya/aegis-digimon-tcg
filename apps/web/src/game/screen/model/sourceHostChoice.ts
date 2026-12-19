import type { DecisionRequest, Permanent } from "@aegis/shared";
import type { CandidateZone } from "../../decisionModel";

type TrashSourceZone = Extract<CandidateZone, "trash" | "opponentTrash">;

export interface SourceHostChoice {
  sourceIds: string[];
  cardIdsBySource: ReadonlyMap<string, ReadonlySet<string>>;
  includesTrash: boolean;
}

const TRASH_SOURCE_ZONES: readonly TrashSourceZone[] = ["trash", "opponentTrash"];

function isTrashSourceZone(zone: CandidateZone | undefined): zone is TrashSourceZone {
  return zone === "trash" || zone === "opponentTrash";
}

/**
 * Whether a dialog pick should first ask where to look.
 *
 * Source selections first pick their host on either battle area, or a trash pile when the
 * effect also offers trash cards, then show only that source's offered cards. The server's
 * candidate list remains the authority for which cards can be selected, including when the
 * player chooses cards across several sources.
 */
export function sourceHostChoiceFor({
  decision,
  answerOnBoard,
  candidates,
  battleArea,
}: {
  decision: DecisionRequest | undefined;
  answerOnBoard: boolean;
  candidates: readonly { instanceId: string; zone?: CandidateZone }[];
  battleArea: readonly Permanent[];
}): SourceHostChoice | undefined {
  if (decision === undefined || answerOnBoard) return undefined;
  if (decision.kind !== "selectCards" && decision.kind !== "chooseTargets") return undefined;
  const isStacked = (zone: CandidateZone | undefined) =>
    zone === "digivolutionCards" || zone === "opponentDigivolutionCards";
  if (
    !candidates.some((candidate) => isStacked(candidate.zone)) ||
    candidates.some((candidate) => !isStacked(candidate.zone) && !isTrashSourceZone(candidate.zone))
  )
    return undefined;
  const cardIdsBySource = new Map<string, Set<string>>();
  for (const candidate of candidates) {
    const sourceId = isTrashSourceZone(candidate.zone)
      ? candidate.zone
      : battleArea.find((permanent) => permanent.stack.some((card) => card.instanceId === candidate.instanceId))
          ?.permanentId;
    if (sourceId === undefined) return undefined;
    const cards = cardIdsBySource.get(sourceId) ?? new Set<string>();
    cards.add(candidate.instanceId);
    cardIdsBySource.set(sourceId, cards);
  }
  const sourceIds = [...battleArea.map((permanent) => permanent.permanentId), ...TRASH_SOURCE_ZONES].filter(
    (sourceId) => cardIdsBySource.has(sourceId),
  );
  return {
    sourceIds,
    cardIdsBySource,
    includesTrash: TRASH_SOURCE_ZONES.some((zone) => cardIdsBySource.has(zone)),
  };
}
