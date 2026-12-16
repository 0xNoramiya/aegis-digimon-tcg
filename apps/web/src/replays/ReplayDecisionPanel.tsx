import { useState } from "react";
import { Check } from "lucide-react";
import type { DecisionRequest, DecisionResponse, GameState } from "@aegis/shared";
import type { ReplayDecision } from "@aegis/shared/replays/ReplayDecision";
import { CardArt } from "@/game/overlay/CardArt";
import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n";
import { useTranslatedCardName } from "@/i18n/useTranslatedCardName";

const MAX_SHOWN_CARDS = 10;

interface KnownCard {
  cardId: string;
  artId?: string;
}

export function ReplayDecisionPanel({
  decisions,
  states,
  players,
  onClose,
}: {
  decisions: readonly ReplayDecision[];
  states: readonly GameState[];
  players: readonly [string, string];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const getCardName = useTranslatedCardName();
  const [page, setPage] = useState(decisions.length - 1);
  const current = Math.min(page, decisions.length - 1);
  const { request, response } = decisions[current]!;
  const cards = knownCards(request, states);
  const source = request.sourceCardId ? { cardId: request.sourceCardId } : undefined;
  const sourceName = source ? getCardName(source.cardId) : undefined;

  return (
    <section
      className="replay-decision"
      data-seat={request.seat}
      aria-live="polite"
      aria-label={t("replay.decision.label")}
    >
      <header className="replay-decision__header">
        <span className="replay-decision__player">
          <span className="replay-decision__dot" aria-hidden="true" />
          {t("replay.decision.heading", { name: players[request.seat] ?? "" })}
        </span>
        {decisions.length > 1 ? (
          <span className="replay-decision__pager">
            <button
              type="button"
              disabled={current === 0}
              onClick={() => setPage(current - 1)}
              aria-label={t("replay.previous")}
            >
              <Icons.ChevronLeft size={16} />
            </button>
            {t("replay.decision.page", { current: current + 1, total: decisions.length })}
            <button
              type="button"
              disabled={current === decisions.length - 1}
              onClick={() => setPage(current + 1)}
              aria-label={t("replay.next")}
            >
              <Icons.ChevronRight size={16} />
            </button>
          </span>
        ) : null}
        <button
          type="button"
          className="replay-decision__close"
          onClick={onClose}
          aria-label={t("replay.decision.hide")}
        >
          <Icons.X size={16} />
        </button>
      </header>
      <div className="replay-decision__question">
        {source ? (
          <span className="replay-decision__source" title={sourceName}>
            <CardArt cardId={source.cardId} width={40} />
          </span>
        ) : null}
        <div>
          {source ? <strong>{sourceName}</strong> : null}
          {request.promptText && request.promptText !== sourceName ? <p>{request.promptText}</p> : null}
        </div>
      </div>
      <DecisionAnswer request={request} response={response} cards={cards} />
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
        <ul className="replay-decision__choices replay-decision__choices--inline">
          <Choice chosen={response.accept} label={t("replay.decision.yes")} />
          <Choice chosen={!response.accept} label={t("replay.decision.no")} />
        </ul>
      );
    case "chooseOption": {
      const choices = request.options?.choices ?? [];
      if (choices.length === 0) return null;
      return (
        <ul className="replay-decision__choices">
          {choices.map((label, index) => (
            <Choice
              key={index}
              chosen={index === response.optionIndex}
              label={request.options?.choiceClauses?.[index] || label}
            />
          ))}
        </ul>
      );
    }
    case "chooseTargets":
    case "selectCards": {
      const chosen = new Set(response.instanceIds);
      const offered = request.options?.visibleInstanceIds ?? request.options?.candidateInstanceIds ?? [];
      const shown = [...new Set([...response.instanceIds, ...offered])];
      if (shown.length === 0 || response.instanceIds.length === 0)
        return <p className="replay-decision__nothing">{t("replay.decision.nothing")}</p>;
      return <CardRow ids={shown} cards={cards} badge={(id) => (chosen.has(id) ? "check" : undefined)} />;
    }
    case "orderCards":
      return <CardRow ids={response.order} cards={cards} badge={(_id, index) => index + 1} />;
    case "orderTriggers": {
      const options = request.options;
      const keys = options?.triggerKeys ?? [];
      const order = response.orderIndexes ?? response.order.map((key) => keys.indexOf(key));
      return (
        <ol className="replay-decision__triggers">
          {order.map((index, position) => {
            const cardId = options?.triggerCardIds?.[index];
            return (
              <li key={`${index}-${position}`}>
                <span className="replay-decision__rank">{position + 1}</span>
                {cardId ? <CardArt cardId={cardId} width={32} /> : null}
                <span>{options?.triggerDescriptions?.[index] || options?.triggerTimings?.[index] || cardId}</span>
              </li>
            );
          })}
        </ol>
      );
    }
  }
}

function Choice({ chosen, label }: { chosen: boolean; label: string }) {
  return (
    <li className="replay-decision__choice" data-chosen={chosen || undefined}>
      {chosen ? <Check size={14} aria-hidden="true" /> : null}
      <span>{label}</span>
    </li>
  );
}

function CardRow({
  ids,
  cards,
  badge,
}: {
  ids: readonly string[];
  cards: Map<string, KnownCard>;
  badge: (id: string, index: number) => "check" | number | undefined;
}) {
  const getCardName = useTranslatedCardName();
  const hidden = ids.length - MAX_SHOWN_CARDS;
  return (
    <ul className="replay-decision__cards">
      {ids.slice(0, MAX_SHOWN_CARDS).map((id, index) => {
        const card = cards.get(id);
        const mark = badge(id, index);
        return (
          <li
            key={id}
            className="replay-decision__card"
            data-chosen={mark !== undefined || undefined}
            title={card ? getCardName(card.cardId) : undefined}
          >
            {card ? (
              <CardArt cardId={card.cardId} artId={card.artId} width={56} />
            ) : (
              <span className="replay-decision__unknown" aria-hidden="true" />
            )}
            {mark !== undefined ? (
              <span className="replay-decision__badge">
                {mark === "check" ? <Check size={14} aria-hidden="true" /> : mark}
              </span>
            ) : null}
          </li>
        );
      })}
      {hidden > 0 ? <li className="replay-decision__more">+{hidden}</li> : null}
    </ul>
  );
}

function knownCards(request: DecisionRequest, states: readonly GameState[]): Map<string, KnownCard> {
  const cards = new Map<string, KnownCard>();
  const remember = (id: string, card: KnownCard) => {
    if (id && card.cardId && !cards.has(id)) cards.set(id, card);
  };
  for (const card of request.options?.visibleCards ?? []) remember(card.instanceId, card);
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
