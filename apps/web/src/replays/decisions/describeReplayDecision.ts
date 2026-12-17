import type { GameState } from "@aegis/shared";
import { getCardDefinition } from "@aegis/shared/cards/registry";
import type { ReplayActionDecision, ReplayDecision, ReplayPromptDecision } from "@aegis/shared/replays/ReplayDecision";
import type { Translate, TranslationKey } from "@/i18n/translationTypes";
import { knownReplayCards, type KnownReplayCard } from "@/replays/decisions/knownReplayCards";

type Params = {
  decision: ReplayDecision;
  states: readonly GameState[];
  getCardName: (cardId: string) => string;
  t: Translate;
};

export interface ReplayDecisionDescription {
  question: string;
  answer: string;
  cardIds: string[];
}

type Helpers = {
  named: (ids: readonly (string | undefined)[]) => KnownReplayCard[];
  listed: (found: readonly KnownReplayCard[], numbered?: boolean) => string;
  yesNo: (accept: boolean) => string;
  getCardName: (cardId: string) => string;
  t: Translate;
};

const ACTION_QUESTION: Record<ReplayActionDecision["answer"]["type"], TranslationKey> = {
  mulligan: "overlay.openingHand",
  declareBlock: "overlay.blockWindow",
  declineBlock: "overlay.blockWindow",
  respondCounter: "overlay.counterTiming",
  respondAlliance: "overlay.allianceWindow",
  respondEvade: "overlay.evadeRules",
  respondBarrier: "overlay.barrierRules",
};

export function describeReplayDecision({ decision, states, getCardName, t }: Params): ReplayDecisionDescription {
  const cards = knownReplayCards("request" in decision ? decision.request : undefined, states);
  const helpers: Helpers = {
    named: (ids) =>
      ids.flatMap((id) => {
        const card = id === undefined ? undefined : cards.get(id);
        return card ? [card] : [];
      }),
    listed: (found, numbered = false) =>
      found.map((card, index) => `${numbered ? `${index + 1}. ` : ""}${getCardName(card.cardId)}`).join(", "),
    yesNo: (accept) => t(accept ? "replay.decision.yes" : "replay.decision.no"),
    getCardName,
    t,
  };
  return "request" in decision
    ? describePrompt(decision, helpers)
    : describeAction(decision, states[0]?.players[decision.seat]?.hand.map((card) => card.instanceId) ?? [], helpers);
}

function described(question: string, answer: string, found: readonly KnownReplayCard[] = []) {
  return { question: question.trim().replace(/[.。．]$/u, ""), answer, cardIds: found.map((card) => card.cardId) };
}

function describePrompt(
  { request, response }: ReplayPromptDecision,
  { named, listed, yesNo, getCardName, t }: Helpers,
): ReplayDecisionDescription {
  const source = request.sourceCardId ? [{ cardId: request.sourceCardId }] : [];
  const options = request.options;
  const sourceName = request.sourceCardId ? getCardName(request.sourceCardId) : "";
  const passage = options?.effectTextEmphasis || options?.effectTextPart;
  const englishName = request.sourceCardId ? getCardDefinition(request.sourceCardId)?.nameEn : undefined;
  const asksOnlyByName = !request.promptText || request.promptText === englishName || request.promptText === sourceName;
  const effect = (passage || options?.effectText)?.replace(/\s+/gu, " ");
  const prompt = asksOnlyByName ? effect : request.promptText;
  const question = prompt && sourceName ? `${sourceName} — ${prompt}` : prompt || sourceName;
  switch (response.kind) {
    case "optional":
      return described(effect ? `${sourceName} — ${effect}` : question, yesNo(response.accept), source);
    case "chooseOption": {
      const label = options?.choiceClauses?.[response.optionIndex] || options?.choices?.[response.optionIndex];
      return described(question, label ?? `#${response.optionIndex + 1}`, source);
    }
    case "chooseTargets":
    case "selectCards": {
      const found = named(response.instanceIds);
      const assemblyCardId = options?.assemblyCardId;
      if (assemblyCardId) {
        const assemblyQuestion = t("overlay.assemblyTitle", { name: getCardName(assemblyCardId) });
        return described(assemblyQuestion, found.length ? listed(found) : t("overlay.assemblyPlayWithout"), found);
      }
      return described(question, found.length ? listed(found) : t("replay.decision.nothing"), found);
    }
    case "orderCards": {
      const found = named(response.order);
      return described(question, listed(found, true), found);
    }
    case "orderTriggers": {
      const keys = options?.triggerKeys ?? [];
      const order = (response.orderIndexes ?? response.order.map((key) => keys.indexOf(key))).filter(
        (index) => index >= 0,
      );
      const answer = order
        .map((index, position) => {
          const cardId = options?.triggerCardIds?.[index];
          const preset = response.optionalAnswersByIndex?.[index] ?? response.optionalAnswers?.[keys[index] ?? ""];
          const name = cardId ? getCardName(cardId) : options?.triggerDescriptions?.[index] || `#${index + 1}`;
          return `${position + 1}. ${name}${typeof preset === "boolean" ? ` (${yesNo(preset)})` : ""}`;
        })
        .join(", ");
      const found = order.flatMap((index) => {
        const cardId = options?.triggerCardIds?.[index];
        return cardId ? [{ cardId }] : [];
      });
      return described(question, answer, found);
    }
  }
}

function describeAction(
  { answer, prompt }: ReplayActionDecision,
  hand: readonly string[],
  { named, listed, yesNo, t }: Helpers,
): ReplayDecisionDescription {
  const question = t(ACTION_QUESTION[answer.type]);
  const subject = named([
    answer.type === "respondEvade" || answer.type === "respondBarrier"
      ? answer.permanentId
      : prompt?.kind === "blockWindowOpened" || prompt?.kind === "counterWindowOpened"
        ? prompt.attackerPermanentId
        : prompt?.kind === "alliancePrompt"
          ? prompt.permanentId
          : undefined,
  ]);
  switch (answer.type) {
    case "mulligan":
      return described(question, t(answer.keep ? "overlay.keep" : "overlay.mulligan"), named(hand));
    case "declareBlock": {
      const blocker = named([answer.blockerPermanentId]);
      return described(question, blocker.length ? listed(blocker) : t("overlay.confirmBlock"), [
        ...subject,
        ...blocker,
      ]);
    }
    case "declineBlock":
      return described(question, t("overlay.takeAttack"), subject);
    case "respondAlliance": {
      const ally = named([answer.allyPermanentId]);
      return described(question, ally.length ? listed(ally) : t("overlay.passAlliance"), [...subject, ...ally]);
    }
    case "respondCounter": {
      const counter = named([answer.sourceInstanceId]);
      return described(question, counter.length ? listed(counter) : t("overlay.passCounter"), [...subject, ...counter]);
    }
    case "respondEvade":
    case "respondBarrier":
      return described(question, yesNo(answer.accept), subject);
  }
}
