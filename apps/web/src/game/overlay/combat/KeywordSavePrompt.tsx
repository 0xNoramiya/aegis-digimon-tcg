import { Button } from "../../../design/primitives";
import { useTranslation } from "../../../i18n";
import { BoardPromptRail } from "../../BoardDecisionRail";
import { useBoardPreview } from "../choice/useBoardPreview";
import { DecisionViewBoardButton } from "../choice/DecisionViewBoardButton";
import { DecisionActionBar } from "@/game/overlay/choice/DecisionActionBar";

/** A keyword's original rules, with use / decline and a way to inspect the board. */
export function KeywordSavePrompt({
  keyword,
  rulesText,
  permanentId,
  onAccept,
  onDecline,
}: {
  keyword: string;
  rulesText: string;
  permanentId?: string;
  onAccept: () => void;
  onDecline: () => void;
}) {
  const { t } = useTranslation();
  const { isViewingBoard, openBoard, boardReturn } = useBoardPreview();
  if (isViewingBoard) return boardReturn;
  const accept = (
    <Button full onClick={onAccept}>
      {t("overlay.use")}
    </Button>
  );
  const decline = (
    <Button full variant="secondary" onClick={onDecline}>
      {t("overlay.notUse")}
    </Button>
  );
  return (
    <BoardPromptRail
      variant="prompt"
      className="keyword-save-overlay"
      sourcePermanentId={permanentId}
      label={keyword}
      prompt={keyword}
      clause={rulesText}
      clauseLang="en"
    >
      <DecisionActionBar
        onOpenBoard={openBoard}
        secondary={decline}
        primary={accept}
        desktop={
          <>
            {accept}
            {decline}
            <DecisionViewBoardButton onOpenBoard={openBoard} />
          </>
        }
      />
    </BoardPromptRail>
  );
}
