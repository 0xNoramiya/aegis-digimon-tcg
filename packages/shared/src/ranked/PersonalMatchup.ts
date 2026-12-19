export const PERSONAL_MATCHUP_LIMIT = 200;

export interface PersonalMatchup {
  archetype: string;
  opponentArchetype: string;
  games: number;
  wins: number;
  losses: number;
  draws: number;
}
