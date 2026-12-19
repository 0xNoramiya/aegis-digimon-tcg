import { useCallback, useState } from "react";
import type { CommunityDeck } from "@aegis/shared/decks/community";
import { communityApi } from "@/community/client";
import { CommunityPage } from "@/community/CommunityPage";
import { CommunitySection } from "@/community/CommunitySection";
import { SuccessToast } from "@/design/SuccessToast";
import { useTranslation } from "@/i18n/useTranslation";
import { ViewerCardLanguage } from "@/screens/cardLanguage/ViewerCardLanguage";
import { CommunityBrowse } from "@/screens/community/CommunityBrowse";
import { CommunityDeckPage } from "@/screens/community/CommunityDeckPage";
import { CommunityMeta } from "@/screens/community/CommunityMeta";
import { CommunityPlayerPage } from "@/screens/community/CommunityPlayerPage";
import "@/screens/community/community.css";

type CommunityScreenParams = {
  deckId: string | undefined;
  playerId?: string;
  section: CommunitySection;
  metaAvailable: boolean | undefined;
  signedIn: boolean;
  accountId: string | undefined;
  isAdmin: boolean;
  onOpenDeck: (id: string) => void;
  onOpenPlayer?: (accountId: string) => void;
  onBack: () => void;
  onSectionChange: (section: CommunitySection) => void;
  onOpenRanked: () => void;
  onPlay: (deck: CommunityDeck) => void;
  onCopy: (deck: CommunityDeck) => void;
};

export function CommunityScreen({
  deckId,
  playerId,
  section,
  metaAvailable,
  signedIn,
  accountId,
  isAdmin,
  onOpenDeck,
  onOpenPlayer,
  onBack,
  onSectionChange,
  onOpenRanked,
  onPlay,
  onCopy,
}: CommunityScreenParams) {
  const { t } = useTranslation();
  const [toast, setToast] = useState<string>();
  const dismissToast = useCallback(() => setToast(undefined), []);
  const activeSection = getActiveSection({ deckId: deckId ?? playerId, section, metaAvailable });

  const copy = (deck: CommunityDeck) => {
    onCopy(deck);
    setToast(t("community.copied", { name: deck.name }));
  };
  return (
    <CommunityPage section={activeSection} metaAvailable={metaAvailable === true} onSectionChange={onSectionChange}>
      <ViewerCardLanguage>
        <CommunityContent
          deckId={deckId}
          playerId={playerId}
          section={section}
          metaAvailable={metaAvailable}
          signedIn={signedIn}
          accountId={accountId}
          isAdmin={isAdmin}
          onOpenDeck={onOpenDeck}
          onOpenPlayer={onOpenPlayer}
          onBack={onBack}
          onOpenRanked={onOpenRanked}
          onPlay={onPlay}
          onCopy={copy}
          onNotice={setToast}
        />
      </ViewerCardLanguage>
      {toast ? <SuccessToast message={toast} onDismiss={dismissToast} /> : null}
    </CommunityPage>
  );
}

type CommunityContentParams = Omit<CommunityScreenParams, "onSectionChange"> & {
  onNotice: (message: string) => void;
};

function CommunityContent({
  deckId,
  playerId,
  section,
  metaAvailable,
  signedIn,
  accountId,
  isAdmin,
  onOpenDeck,
  onOpenPlayer,
  onBack,
  onOpenRanked,
  onPlay,
  onCopy,
  onNotice,
}: CommunityContentParams) {
  const { t } = useTranslation();
  const withDeck = (action: (deck: CommunityDeck) => void) => (id: string) => {
    communityApi
      .deck(id)
      .then(action)
      .catch(() => onOpenDeck(id));
  };
  if (playerId && !deckId) {
    return (
      <CommunityPlayerPage
        playerId={playerId}
        signedIn={signedIn}
        accountId={accountId}
        onBack={onBack}
        onOpenDeck={onOpenDeck}
        onPlay={withDeck(onPlay)}
        onCopy={withDeck(onCopy)}
      />
    );
  }
  if (deckId) {
    return (
      <CommunityDeckPage
        deckId={deckId}
        signedIn={signedIn}
        accountId={accountId}
        isAdmin={isAdmin}
        onBack={onBack}
        onPlay={onPlay}
        onCopy={onCopy}
        onNotice={onNotice}
        onOpenPlayer={onOpenPlayer}
      />
    );
  }
  if (section === CommunitySection.META.value && metaAvailable === true) {
    return <CommunityMeta onOpenRanked={onOpenRanked} />;
  }
  if (section === CommunitySection.META.value && metaAvailable === undefined) {
    return <p role="status">{t("common.loading")}</p>;
  }
  return (
    <CommunityBrowse
      signedIn={signedIn}
      accountId={accountId}
      onOpenDeck={onOpenDeck}
      onOpenPlayer={onOpenPlayer}
      onPlay={withDeck(onPlay)}
      onCopy={withDeck(onCopy)}
    />
  );
}

type GetActiveSectionParams = {
  deckId: string | undefined;
  section: CommunitySection;
  metaAvailable: boolean | undefined;
};

function getActiveSection({ deckId, section, metaAvailable }: GetActiveSectionParams): CommunitySection {
  if (!deckId && section === CommunitySection.META.value && metaAvailable === true) {
    return CommunitySection.META.value;
  }
  return CommunitySection.DECKS.value;
}
