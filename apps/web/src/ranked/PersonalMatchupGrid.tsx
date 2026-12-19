import type { PersonalMatchup } from "@aegis/shared/ranked/PersonalMatchup";
import { useTranslation } from "@/i18n/useTranslation";
import { useRankedRequest } from "@/ranked/useRankedRequest";
import { getArchetypeName } from "@/screens/community/getArchetypeName";
import { getWinrateTone } from "@/screens/community/getWinrateTone";

const GRID_SIZE = 8;

type Props = { format: string; origin: string; from: number; until: number };

function topArchetypes(rows: readonly PersonalMatchup[], pick: (row: PersonalMatchup) => string): string[] {
  const games = new Map<string, number>();
  for (const row of rows) games.set(pick(row), (games.get(pick(row)) ?? 0) + row.games);
  return [...games.entries()]
    .sort((first, second) => second[1] - first[1] || first[0].localeCompare(second[0]))
    .slice(0, GRID_SIZE)
    .map(([archetype]) => archetype);
}

export function PersonalMatchupGrid({ format, origin, from, until }: Props) {
  const { t, locale } = useTranslation();
  const query = new URLSearchParams({ format, origin, from: String(from), until: String(until) });
  const { data, error } = useRankedRequest<PersonalMatchup[]>(`/ranked/matchups/mine?${query}`, { poll: false });
  const percent = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 0 });
  const name = (archetype: string) =>
    getArchetypeName({ name: archetype, locale, unknownLabel: t("ranked.season.unknown") });
  const rows = data ?? [];
  const mine = topArchetypes(rows, (row) => row.archetype);
  const opponents = topArchetypes(rows, (row) => row.opponentArchetype);
  const cell = (archetype: string, opponent: string) =>
    rows.find((row) => row.archetype === archetype && row.opponentArchetype === opponent);
  return (
    <section className="ranked-personal-matchups" aria-labelledby="ranked-personal-matchups-title">
      <h3 id="ranked-personal-matchups-title">{t("ranked.personalMatchups.title")}</h3>
      <p className="ranked-muted">{t("ranked.personalMatchups.hint")}</p>
      {error ? <p role="alert">{t("ranked.season.error")}</p> : null}
      {!data && !error ? <p role="status">{t("common.loading")}</p> : null}
      {data?.length === 0 ? <p className="ranked-empty">{t("ranked.personalMatchups.empty")}</p> : null}
      {rows.length ? (
        <div
          className="ranked-table-scroll"
          tabIndex={0}
          role="region"
          aria-labelledby="ranked-personal-matchups-title"
        >
          <table className="ranked-table ranked-matchup-grid">
            <thead>
              <tr>
                <th scope="col">{t("ranked.personalMatchups.corner")}</th>
                {opponents.map((opponent) => (
                  <th key={opponent} scope="col">
                    {name(opponent)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {mine.map((archetype) => (
                <tr key={archetype}>
                  <th scope="row">{name(archetype)}</th>
                  {opponents.map((opponent) => {
                    const matchup = cell(archetype, opponent);
                    if (!matchup) return <td key={opponent} data-empty="true" />;
                    const winrate = matchup.wins / matchup.games;
                    return (
                      <td key={opponent} data-tone={getWinrateTone(winrate)}>
                        <strong>{percent.format(winrate)}</strong>
                        <small>
                          {t("ranked.personalMatchups.record", {
                            wins: matchup.wins,
                            losses: matchup.losses,
                            draws: matchup.draws,
                          })}
                        </small>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
