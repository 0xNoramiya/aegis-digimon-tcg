import type { Filter } from "@aegis/shared";
import type { EffectContext } from "../../EffectContext.js";
import { permanentMatchesFilter } from "../matching/permanent.js";
import { affectabilityBySource } from "./permanents.js";

export function stackHostMatches(
  ctx: EffectContext,
  hostFilter: Filter["hostFilter"],
  hostPermanentId: string | undefined,
): boolean {
  if (hostPermanentId === undefined) return true;
  if (!affectabilityBySource(ctx)(hostPermanentId)) return false;
  if (hostFilter?.sourceRef === "triggerSubject") {
    const triggerSubjectId =
      ctx.trigger.subjectPermanentId ?? ctx.trigger.attackerPermanentId ?? ctx.trigger.deletedPermanentId;
    return hostPermanentId === triggerSubjectId;
  }
  if (hostFilter?.isSelfRef === true) {
    return ctx.source.permanent()?.permanentId === hostPermanentId;
  }
  const boundRef = (hostFilter as { boundRef?: string } | undefined)?.boundRef;
  if (boundRef !== undefined) {
    return ctx.selections?.get(boundRef) === hostPermanentId;
  }
  const host = ctx.game.permanentById(hostPermanentId);
  if (host === undefined) return true;
  if (host.inBreeding && !namesBreedingArea(hostFilter) && ctx.source.permanent() !== host) return false;
  return hostFilter === undefined || permanentMatchesFilter(ctx, host, hostFilter, ctx.source);
}

function namesBreedingArea(hostFilter: Filter["hostFilter"]): boolean {
  const zone = hostFilter?.zone;
  return zone === "breeding" || (Array.isArray(zone) && zone.includes("breeding"));
}
