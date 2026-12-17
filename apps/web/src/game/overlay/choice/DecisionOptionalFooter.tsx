import type { DecisionResponse } from "@aegis/shared";
import { Button } from "../../../design/primitives";
import { Icons } from "../../../design/icons";
import { useTranslation } from "../../../i18n";
import { DecisionActionBar } from "@/game/overlay/choice/DecisionActionBar";
import { DecisionViewBoardButton } from "./DecisionViewBoardButton";

export function DecisionOptionalFooter({
  onRespond,
  onOpenBoard,
}: {
  onRespond: (response: DecisionResponse) => void;
  onOpenBoard: () => void;
}) {
  const { t } = useTranslation();
  const activate = (
    <Button full size="lg" icon={Icons.Sparkles} onClick={() => onRespond({ kind: "optional", accept: true })}>
      {t("overlay.activate")}
    </Button>
  );
  const decline = (
    <Button full size="lg" variant="secondary" onClick={() => onRespond({ kind: "optional", accept: false })}>
      {t("overlay.decline")}
    </Button>
  );
  return (
    <DecisionActionBar
      onOpenBoard={onOpenBoard}
      secondary={decline}
      primary={activate}
      desktop={
        <div className="decision-overlay__footer decision-overlay__choices">
          {activate}
          {decline}
          <DecisionViewBoardButton onOpenBoard={onOpenBoard} />
        </div>
      }
    />
  );
}
