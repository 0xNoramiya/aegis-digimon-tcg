import { useEffect, useState } from "react";
import type { CommunityPlayer } from "@aegis/shared/decks/CommunityPlayer";
import { communityApi } from "@/community/client";
import { Icons } from "@/design/icons";
import { Avatar } from "@/design/primitives";
import { Panel } from "@/design/surfaces";
import { useTranslation } from "@/i18n/useTranslation";
import { CopyLinkButton } from "@/screens/CopyLinkButton";
import { CommunityDeckTile } from "@/screens/community/CommunityDeckTile";

type CommunityPlayerPageParams = {
  playerId: string;
  signedIn: boolean;
  accountId: string | undefined;
  onBack: () => void;
  onOpenDeck: (id: string) => void;
  onPlay: (id: string) => void;
  onCopy: (id: string) => void;
};

type Load = { status: "loading" } | { status: "missing" } | { status: "ready"; player: CommunityPlayer };

export function CommunityPlayerPage({
  playerId,
  signedIn,
  accountId,
  onBack,
  onOpenDeck,
  onPlay,
  onCopy,
}: CommunityPlayerPageParams) {
  const { t } = useTranslation();
  const [load, setLoad] = useState<Load>({ status: "loading" });

  useEffect(() => {
    let current = true;
    setLoad({ status: "loading" });
    communityApi
      .player(playerId)
      .then((player) => {
        if (current) setLoad({ status: "ready", player });
      })
      .catch(() => {
        if (current) setLoad({ status: "missing" });
      });
    return () => {
      current = false;
    };
  }, [playerId]);

  const back = (
    <button type="button" className="community-back" onClick={onBack}>
      <Icons.ArrowLeft size={16} />
      {t("community.back")}
    </button>
  );

  if (load.status !== "ready") {
    return (
      <div className="community-player-page">
        {back}
        <p className="community-empty" role="status">
          {load.status === "loading" ? t("common.loading") : t("community.playerNotFound")}
        </p>
      </div>
    );
  }

  const { player } = load;
  return (
    <div className="community-player-page">
      {back}
      <Panel as="div" className="community-player-hero">
        <Avatar name={player.displayName} avatarId={player.avatarId} avatarUrl={player.avatarUrl} size={64} />
        <h2 className="aegis-page-title">{player.displayName}</h2>
        <CopyLinkButton route={{ screen: "community", communityPlayerId: player.id }} size="sm" />
      </Panel>
      <section aria-labelledby="community-player-decks">
        <h3 id="community-player-decks" className="community-player-page__title">
          {t("community.playerDecks")}
        </h3>
        {player.decks.length === 0 ? (
          <p className="community-empty" role="status">
            {t("community.playerNoDecks")}
          </p>
        ) : (
          <div className="community-deck-grid">
            {player.decks.map((deck) => (
              <CommunityDeckTile
                key={deck.id}
                deck={deck}
                signedIn={signedIn}
                accountId={accountId}
                onOpen={() => onOpenDeck(deck.id)}
                onCopy={() => onCopy(deck.id)}
                onPlay={() => onPlay(deck.id)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
