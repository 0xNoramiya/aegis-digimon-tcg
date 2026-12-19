export function linkOccurrenceIdentity(
  subjectPermanentId: string | undefined,
  linkedInstanceIds: readonly string[],
): string {
  return `link:${subjectPermanentId ?? ""}:${[...linkedInstanceIds].sort().join(",")}`;
}
