import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Check, Maximize2, Minimize2, X } from "lucide-react";
import type { DecisionRequest, DecisionResponse, GameState } from "@aegis/shared";
import { CardArt } from "@/game/overlay/CardArt";
import { useDraggableWindow, type WindowPosition } from "@/game/chat/useDraggableWindow";
import { PromptMoveHandle } from "@/game/overlay/choice/PromptMoveHandle";
import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";
import type { ReplayDecisionEntry } from "@/replays/decisions/ReplayDecisionEntry";
import type { TranslationKey } from "@/i18n/translationTypes";
import type { ReplayActionDecision } from "@aegis/shared/replays/ReplayDecision";
import { replayDecisionSeat } from "@aegis/shared/replays/replayDecisionSeat";

const MAX_SHOWN_CARDS = 8;
const VIEWPORT_GUTTER_PX = 12;
const PANEL_WIDTH_PX = 392;

interface KnownCard {
  cardId: string;
  artId?: string;
}

export function ReplayDecisionPanel({
  entry,
  total,
  live,
  turn,
  states,
  players,
  minimized,
  savedPosition,
  onPrevious,
  onNext,
  onMinimizedChange,
  onPositionChange,
  onClose,
}: {
  entry: ReplayDecisionEntry;
  total: number;
  live: boolean;
  turn: number;
  states: readonly GameState[];
  players: readonly [string, string];
  minimized: boolean;
  savedPosition?: WindowPosition;
  onPrevious?: () => void;
  onNext?: () => void;
  onMinimizedChange: (minimized: boolean) => void;
  onPositionChange: (position: WindowPosition | undefined) => void;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const panel = useRef<HTMLElement>(null);
  const drag = useDraggableWindow(panel, { viewportGutter: VIEWPORT_GUTTER_PX });
  const lastReported = useRef(drag.position);
  useEffect(() => {
    if (drag.position === lastReported.current) return;
    lastReported.current = drag.position;
    onPositionChange(drag.position);
  }, [drag.position, onPositionChange]);

  const decision = entry.decision;
  const request = "request" in decision ? decision.request : undefined;
  const action = "request" in decision ? undefined : decision;
  const seat = replayDecisionSeat(decision);
  const cards = knownCards(request, states);
  const sourceCardId = action ? cards.get(actionSubjectId(action) ?? "")?.cardId : request?.sourceCardId;
  const sourceName = sourceCardId ? getCardName(sourceCardId) : undefined;
  const prompt = action ? t(ACTION_QUESTION[action.answer.type]) : request?.promptText;
  const question = prompt && prompt !== sourceName ? prompt : undefined;
  const placed = drag.position ?? (savedPosition && keepReachable(savedPosition));
  const player = players[seat] ?? "";

  return (
    <section
      ref={panel}
      className="replay-decision"
      data-seat={seat}
      data-live={live || undefined}
      data-minimized={minimized || undefined}
      data-placed={placed ? "" : undefined}
      aria-label={t("replay.decision.label")}
      style={
        placed
          ? ({
              "--replay-decision-left": `${placed.left}px`,
              "--replay-decision-top": `${placed.top}px`,
            } as CSSProperties)
          : undefined
      }
    >
      <header className="replay-decision__bar" {...drag.handleProps}>
        <PromptMoveHandle drag={drag} className="replay-decision__grip" label={t("replay.decision.move")} />
        <span className="replay-decision__seat" aria-hidden="true">
          S{seat}
        </span>
        <span className="replay-decision__who">
          <strong>{player}</strong>
          <small>
            {live ? null : <span className="replay-decision__earlier">{t("replay.decision.earlier")} · </span>}
            {t("replay.turn")} {turn} · {t("replay.decision.count", { current: entry.number, total })}
          </small>
        </span>
        {minimized ? (
          <span className="replay-decision__summary">{answerSummary(entry, cards, getCardName, t)}</span>
        ) : null}
        <span className="replay-decision__actions">
          <button
            type="button"
            onClick={() => onMinimizedChange(!minimized)}
            aria-label={t(minimized ? "replay.decision.expand" : "replay.decision.minimize")}
            title={t(minimized ? "replay.decision.expand" : "replay.decision.minimize")}
            aria-expanded={!minimized}
          >
            {minimized ? <Maximize2 size={15} aria-hidden="true" /> : <Minimize2 size={15} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("replay.decision.hide")}
            title={t("replay.decision.hide")}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </span>
      </header>
      {minimized ? null : (
        <>
          <div className="replay-decision__question" aria-live="polite">
            {sourceCardId ? (
              <span className="replay-decision__source">
                <CardArt cardId={sourceCardId} width={58} />
              </span>
            ) : null}
            <div className="replay-decision__copy">
              {sourceName && question ? <span className="replay-decision__card-name">{sourceName}</span> : null}
              <p>{question ?? sourceName}</p>
            </div>
          </div>
          <div className="replay-decision__answer">
            <span className="replay-decision__label">{t("replay.decision.answer")}</span>
            {"request" in decision ? (
              <DecisionAnswer request={decision.request} response={decision.response} cards={cards} />
            ) : (
              <ActionAnswer decision={decision} cards={cards} hand={openingHand(states[0], seat)} />
            )}
          </div>
          <footer className="replay-decision__nav">
            <button type="button" disabled={!onPrevious} onClick={onPrevious}>
              <Icons.ChevronLeft size={16} />
              {t("replay.decision.previous")}
            </button>
            <button type="button" disabled={!onNext} onClick={onNext}>
              {t("replay.decision.next")}
              <Icons.ChevronRight size={16} />
            </button>
          </footer>
        </>
      )}
    </section>
  );
}

function DecisionAnswer({
  request,
  response,
  cards,
}: {
  request: DecisionRequest;
  response: DecisionResponse;
  cards: Map<string, KnownCard>;
}) {
  const { t } = useTranslation();
  switch (response.kind) {
    case "optional":
      return (
        <div className="replay-decision__verdict" role="list">
          <Verdict chosen={response.accept} tone="accept">
            {t("replay.decision.yes")}
          </Verdict>
          <Verdict chosen={!response.accept} tone="decline">
            {t("replay.decision.no")}
          </Verdict>
        </div>
      );
    case "chooseOption": {
      const choices = request.options?.choices ?? [];
      return (
        <ol className="replay-decision__options">
          {choices.map((label, index) => (
            <li key={index} data-chosen={index === response.optionIndex || undefined}>
              <span className="replay-decision__marker" aria-hidden="true">
                {index === response.optionIndex ? <Check size={13} strokeWidth={3} /> : null}
              </span>
              <span>{request.options?.choiceClauses?.[index] || label}</span>
            </li>
          ))}
        </ol>
      );
    }
    case "chooseTargets":
    case "selectCards": {
      if (response.instanceIds.length === 0)
        return <p className="replay-decision__nothing">{t("replay.decision.nothing")}</p>;
      const chosen = new Set(response.instanceIds);
      const offered = request.options?.visibleInstanceIds ?? request.options?.candidateInstanceIds ?? [];
      const shown = [...new Set([...response.instanceIds, ...offered])];
      return <CardStrip ids={shown} cards={cards} mark={(id) => (chosen.has(id) ? "check" : undefined)} />;
    }
    case "orderCards":
      return <CardStrip ids={response.order} cards={cards} mark={(_id, index) => index + 1} />;
    case "orderTriggers": {
      const options = request.options;
      const keys = options?.triggerKeys ?? [];
      const order = (response.orderIndexes ?? response.order.map((key) => keys.indexOf(key))).filter(
        (index) => index >= 0,
      );
      return (
        <ol className="replay-decision__triggers">
          {order.map((index, position) => {
            const cardId = options?.triggerCardIds?.[index];
            const preset = response.optionalAnswersByIndex?.[index] ?? response.optionalAnswers?.[keys[index] ?? ""];
            return (
              <li key={`${index}-${position}`}>
                <span className="replay-decision__rank">{position + 1}</span>
                {cardId ? <CardArt cardId={cardId} width={30} /> : null}
                <span>{options?.triggerDescriptions?.[index] || options?.triggerTimings?.[index] || cardId}</span>
                {typeof preset === "boolean" ? (
                  <span className="replay-decision__preset" data-tone={preset ? "accept" : "decline"}>
                    {t(preset ? "replay.decision.yes" : "replay.decision.no")}
                  </span>
                ) : null}
              </li>
            );
          })}
        </ol>
      );
    }
  }
}

function ActionAnswer({
  decision,
  cards,
  hand,
}: {
  decision: ReplayActionDecision;
  cards: Map<string, KnownCard>;
  hand: readonly string[];
}) {
  const { t } = useTranslation();
  const { answer, prompt } = decision;
  switch (answer.type) {
    case "mulligan":
      return (
        <>
          <div className="replay-decision__verdict" role="list">
            <Verdict chosen={answer.keep} tone="accept">
              {t("overlay.keep")}
            </Verdict>
            <Verdict chosen={!answer.keep} tone="decline">
              {t("overlay.mulligan")}
            </Verdict>
          </div>
          <CardStrip ids={hand} cards={cards} mark={() => undefined} dim={false} />
        </>
      );
    case "declareBlock":
    case "declineBlock":
    case "respondAlliance": {
      const chosen =
        answer.type === "declareBlock"
          ? answer.blockerPermanentId
          : answer.type === "respondAlliance"
            ? answer.allyPermanentId
            : undefined;
      const offered =
        prompt?.kind === "blockWindowOpened"
          ? prompt.eligibleBlockerIds
          : prompt?.kind === "alliancePrompt"
            ? prompt.eligibleAllyIds
            : [];
      if (chosen === undefined)
        return (
          <>
            <p className="replay-decision__nothing">
              {t(answer.type === "respondAlliance" ? "overlay.passAlliance" : "overlay.takeAttack")}
            </p>
            {offered.length > 0 ? <CardStrip ids={offered} cards={cards} mark={() => undefined} /> : null}
          </>
        );
      return (
        <CardStrip
          ids={[...new Set([chosen, ...offered])]}
          cards={cards}
          mark={(id) => (id === chosen ? "check" : undefined)}
        />
      );
    }
    case "respondCounter":
      return answer.sourceInstanceId ? (
        <CardStrip ids={[answer.sourceInstanceId]} cards={cards} mark={() => "check"} />
      ) : (
        <p className="replay-decision__nothing">{t("overlay.passCounter")}</p>
      );
    case "respondEvade":
    case "respondBarrier":
      return (
        <div className="replay-decision__verdict" role="list">
          <Verdict chosen={answer.accept} tone="accept">
            {t("replay.decision.yes")}
          </Verdict>
          <Verdict chosen={!answer.accept} tone="decline">
            {t("replay.decision.no")}
          </Verdict>
        </div>
      );
  }
}

function Verdict({ chosen, tone, children }: { chosen: boolean; tone: "accept" | "decline"; children: ReactNode }) {
  return (
    <span role="listitem" className="replay-decision__choice" data-tone={tone} data-chosen={chosen || undefined}>
      {chosen ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

function CardStrip({
  ids,
  cards,
  mark,
  dim = true,
}: {
  ids: readonly string[];
  cards: Map<string, KnownCard>;
  mark: (id: string, index: number) => "check" | number | undefined;
  dim?: boolean;
}) {
  const getCardName = useTranslatedCardName();
  const hidden = ids.length - MAX_SHOWN_CARDS;
  return (
    <ul className="replay-decision__cards">
      {ids.slice(0, MAX_SHOWN_CARDS).map((id, index) => {
        const card = cards.get(id);
        const badge = mark(id, index);
        return (
          <li
            key={id}
            data-chosen={badge !== undefined || undefined}
            data-plain={dim ? undefined : ""}
            title={card ? getCardName(card.cardId) : undefined}
          >
            {card ? (
              <CardArt cardId={card.cardId} artId={card.artId} width={54} />
            ) : (
              <span className="replay-decision__unknown" aria-hidden="true" />
            )}
            {badge !== undefined ? (
              <span className="replay-decision__badge">
                {badge === "check" ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : badge}
              </span>
            ) : null}
          </li>
        );
      })}
      {hidden > 0 ? <li className="replay-decision__more">+{hidden}</li> : null}
    </ul>
  );
}

function answerSummary(
  entry: ReplayDecisionEntry,
  cards: Map<string, KnownCard>,
  getCardName: (cardId: string) => string,
  t: ReturnType<typeof useTranslation>["t"],
): string {
  const decision = entry.decision;
  if (!("request" in decision)) return actionSummary(decision, cards, getCardName, t);
  const { request, response } = decision;
  switch (response.kind) {
    case "optional":
      return t(response.accept ? "replay.decision.yes" : "replay.decision.no");
    case "chooseOption":
      return request.options?.choices?.[response.optionIndex] ?? "";
    case "chooseTargets":
    case "selectCards": {
      const first = response.instanceIds[0];
      if (first === undefined) return t("replay.decision.nothing");
      const card = cards.get(first);
      const name = card ? getCardName(card.cardId) : "";
      return response.instanceIds.length > 1 ? `${name} +${response.instanceIds.length - 1}` : name;
    }
    case "orderCards":
    case "orderTriggers":
      return t("replay.decision.ordered");
  }
}

function actionSummary(
  { answer }: ReplayActionDecision,
  cards: Map<string, KnownCard>,
  getCardName: (cardId: string) => string,
  t: ReturnType<typeof useTranslation>["t"],
): string {
  const nameOf = (id: string | undefined) => {
    const card = id === undefined ? undefined : cards.get(id);
    return card ? getCardName(card.cardId) : undefined;
  };
  switch (answer.type) {
    case "mulligan":
      return t(answer.keep ? "overlay.keep" : "overlay.mulligan");
    case "declareBlock":
      return nameOf(answer.blockerPermanentId) ?? t("overlay.confirmBlock");
    case "declineBlock":
      return t("overlay.takeAttack");
    case "respondAlliance":
      return nameOf(answer.allyPermanentId) ?? t("overlay.passAlliance");
    case "respondCounter":
      return nameOf(answer.sourceInstanceId) ?? t("replay.decision.nothing");
    case "respondEvade":
    case "respondBarrier":
      return t(answer.accept ? "replay.decision.yes" : "replay.decision.no");
  }
}

const ACTION_QUESTION: Record<ReplayActionDecision["answer"]["type"], TranslationKey> = {
  mulligan: "overlay.mulligan",
  declareBlock: "overlay.blockWindow",
  declineBlock: "overlay.blockWindow",
  respondCounter: "overlay.counterTiming",
  respondAlliance: "overlay.allianceWindow",
  respondEvade: "overlay.evadeRules",
  respondBarrier: "overlay.barrierRules",
};

function actionSubjectId({ answer, prompt }: ReplayActionDecision): string | undefined {
  if (answer.type === "respondEvade" || answer.type === "respondBarrier") return answer.permanentId;
  if (prompt?.kind === "blockWindowOpened" || prompt?.kind === "counterWindowOpened") return prompt.attackerPermanentId;
  if (prompt?.kind === "alliancePrompt") return prompt.permanentId;
  return undefined;
}

function openingHand(state: GameState | undefined, seat: number): string[] {
  return state?.players[seat]?.hand.map((card) => card.instanceId) ?? [];
}

function keepReachable({ left, top }: WindowPosition): WindowPosition {
  return {
    left: Math.max(
      VIEWPORT_GUTTER_PX,
      Math.min(
        left,
        window.innerWidth - Math.min(PANEL_WIDTH_PX, window.innerWidth - 2 * VIEWPORT_GUTTER_PX) - VIEWPORT_GUTTER_PX,
      ),
    ),
    top: Math.min(Math.max(top, VIEWPORT_GUTTER_PX), window.innerHeight - 64),
  };
}

function knownCards(request: DecisionRequest | undefined, states: readonly GameState[]): Map<string, KnownCard> {
  const cards = new Map<string, KnownCard>();
  const remember = (id: string, card: KnownCard) => {
    if (id && card.cardId && !cards.has(id)) cards.set(id, card);
  };
  for (const card of request?.options?.visibleCards ?? []) remember(card.instanceId, card);
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (typeof value !== "object" || value === null) return;
    const entry = value as Record<string, unknown>;
    if (typeof entry.instanceId === "string" && typeof entry.cardId === "string")
      remember(entry.instanceId, {
        cardId: entry.cardId,
        artId: typeof entry.artId === "string" ? entry.artId : undefined,
      });
    if (typeof entry.permanentId === "string" && typeof entry.topCard === "object" && entry.topCard !== null) {
      const top = entry.topCard as Record<string, unknown>;
      if (typeof top.cardId === "string")
        remember(entry.permanentId, {
          cardId: top.cardId,
          artId: typeof top.artId === "string" ? top.artId : undefined,
        });
    }
    for (const child of Object.values(entry)) if (typeof child === "object") visit(child);
  };
  for (const state of states) visit(state.players);
  return cards;
}
