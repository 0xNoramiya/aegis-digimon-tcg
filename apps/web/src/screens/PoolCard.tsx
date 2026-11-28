import { useCardImageLanguage } from "@/screens/cardLanguage/useCardImageLanguage";
import { findCardArtForLanguage } from "@aegis/shared/cards/findCardArtForLanguage";
/* One card in the builder's pool, with the steppers that add or remove copies. */

import { formatCopyLimit, formatRestrictionLabel, type DeckFormat } from "@aegis/shared";
import { CardFull } from "../design/cards";
import { Icons } from "../design/icons";
import { useTranslation } from "../i18n";
import { isBetaCard } from "@/screens/isBetaCard";
import "./deckBuilder.css";

export function PoolCard({
  cardId,
  format = "standard",
  inDeck,
  atMax,
  pairConflict,
  onAdd,
  onRemove,
  onOpen,
  selected,
}: {
  cardId: string;
  format?: DeckFormat;
  inDeck: number;
  atMax: boolean;
  pairConflict: boolean;
  onAdd: () => void;
  onRemove: () => void;
  onOpen: () => void;
  selected: boolean;
}) {
  const { t } = useTranslation();
  const language = useCardImageLanguage();
  const banLabel = pairConflict ? t("deck.pairBadge") : formatRestrictionLabel(cardId, format);
  const banned = formatCopyLimit(cardId, format) === 0;
  const blocked = banned || pairConflict;
  const hasCopies = inDeck > 0;
  const beta = isBetaCard(cardId, format);
  return (
    <div className="deck-pool-card" data-in-deck={hasCopies} data-blocked={blocked}>
      <div className="deck-pool-card__art">
        <CardFull
          cardId={cardId}
          artId={findCardArtForLanguage({ cardId, language })?.artId}
          width={132}
          selected={selected}
          count={hasCopies ? inDeck : undefined}
          dim={banned}
          onClick={() => {
            if (!blocked && !atMax) onAdd();
          }}
        />
        {blocked ? <div className="deck-pool-card__tint" /> : null}
        {banLabel || beta ? (
          <div className="deck-pool-card__badges">
            {banLabel ? (
              <div className="deck-pool-card__restriction" data-tone={blocked ? "danger" : "warning"}>
                {banLabel}
              </div>
            ) : null}
            {beta ? (
              <div className="deck-pool-card__restriction" data-tone="beta" title={t("beta.cardHint")}>
                {t("beta.tag")}
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="deck-pool-card__bar">
        <button
          type="button"
          className="deck-pool-card__info"
          onClick={onOpen}
          aria-label={t("deck.cardInfo")}
          title={t("deck.cardDetails")}
        >
          <Icons.Info size={16} aria-hidden="true" />
        </button>
        {hasCopies ? (
          <div className="deck-pool-card-stepper">
            <button type="button" onClick={onRemove} aria-label={t("common.remove")}>
              <Icons.Minus size={15} aria-hidden="true" />
            </button>
            <span aria-label={`${inDeck}`}>{inDeck}</span>
            <button type="button" onClick={onAdd} aria-label={t("common.add")} disabled={atMax || banned}>
              <Icons.Plus size={15} aria-hidden="true" />
            </button>
          </div>
        ) : (
          <button type="button" className="deck-pool-card__add" onClick={onAdd} disabled={atMax || blocked}>
            {banned ? null : <Icons.Plus size={14} aria-hidden="true" />}
            {banned ? t("common.banned") : atMax ? t("common.max") : t("common.add")}
          </button>
        )}
      </div>
    </div>
  );
}
