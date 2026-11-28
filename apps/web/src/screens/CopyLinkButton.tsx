import { useEffect, useState } from "react";
import { Button, type ButtonSize } from "@/design/primitives";
import { Icons } from "@/design/icons";
import { useTranslation } from "@/i18n/useTranslation";
import { pathForRoute, type AppRoute } from "@/routes";

type CopyLinkButtonParams = { route: AppRoute; size?: ButtonSize };

const COPIED_RESET_MS = 2_000;

export function CopyLinkButton({ route, size }: CopyLinkButtonParams) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) {
      return undefined;
    }
    const timer = window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  if (typeof navigator === "undefined" || !navigator.clipboard) {
    return null;
  }

  async function copyLink() {
    await navigator.clipboard.writeText(new URL(pathForRoute(route), window.location.origin).toString());
    setCopied(true);
  }

  return (
    <Button variant="secondary" size={size} icon={copied ? Icons.Check : Icons.Copy} onClick={() => void copyLink()}>
      <span aria-live="polite">{t(copied ? "common.linkCopied" : "common.copyLink")}</span>
    </Button>
  );
}
