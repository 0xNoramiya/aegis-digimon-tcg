import { Button } from "../../../design/primitives";
import { Icons } from "../../../design/icons";
import { useTranslation } from "../../../i18n";
import { DecisionActionBar } from "@/game/overlay/choice/DecisionActionBar";
import { DecisionViewBoardButton } from "./DecisionViewBoardButton";

export function DecisionOrderCardsFooter({
  onConfirm,
  onOpenBoard,
}: {
  onConfirm: () => void;
  onOpenBoard: () => void;
}) {
  const { t } = useTranslation();
  const confirm = (
    <Button full size="lg" icon={Icons.Check} onClick={onConfirm}>
      {t("overlay.confirmOrder")}
    </Button>
  );
  return (
    <DecisionActionBar
      onOpenBoard={onOpenBoard}
      primary={confirm}
      desktop={
        <div className="game-actions-row decision-overlay__footer">
          <DecisionViewBoardButton onOpenBoard={onOpenBoard} />
          {confirm}
        </div>
      }
    />
  );
}
