import { useId, useState, type FormEvent } from "react";
import { Button, Field } from "@/design/primitives";
import { Icons } from "@/design/icons";
import type { DeckListing } from "@/game/decks";
import { useTranslation } from "@/i18n/useTranslation";
import "@/screens/deckExportModal.css";

type DeckFolderDialogParams = {
  deck: DeckListing;
  folders: readonly string[];
  onMove: (folder: string | undefined) => void;
  onClose: () => void;
};

export function DeckFolderDialog({ deck, folders, onMove, onClose }: DeckFolderDialogParams) {
  const { t } = useTranslation();
  const titleId = useId();
  const [folder, setFolder] = useState(deck.folder ?? "");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onMove(folder.trim() || undefined);
  };
  return (
    <div
      className="deck-modal-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={(event) => {
        if (event.key === "Escape") onClose();
      }}
    >
      <form className="deck-modal deck-folder-dialog" onSubmit={submit}>
        <h2 id={titleId} className="deck-modal__title">
          {t("deck.folderMoveTitle", { name: deck.name })}
        </h2>
        <p className="deck-modal__hint">{t("deck.folderHint")}</p>
        {folders.length > 0 ? (
          <div className="deck-folder-dialog__options" role="group" aria-label={t("deck.folderExisting")}>
            {folders.map((option) => (
              <button
                key={option}
                type="button"
                className="deck-folder-chip"
                aria-pressed={folder.trim() === option}
                onClick={() => setFolder(option)}
              >
                <Icons.Folder size={14} />
                {option}
              </button>
            ))}
          </div>
        ) : null}
        <Field
          label={t("deck.folderName")}
          placeholder={t("deck.folderPlaceholder")}
          maxLength={40}
          value={folder}
          autoFocus
          onChange={(event) => setFolder(event.target.value)}
        />
        <div className="deck-modal__actions">
          {deck.folder ? (
            <Button variant="ghost" size="sm" onClick={() => onMove(undefined)}>
              {t("deck.folderRemove")}
            </Button>
          ) : null}
          <Button variant="secondary" size="sm" onClick={onClose}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" size="sm" icon={Icons.Folder}>
            {t("common.save")}
          </Button>
        </div>
      </form>
    </div>
  );
}
