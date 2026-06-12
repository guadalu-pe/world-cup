export type Stage = 'group' | 'r32' | 'r16' | 'qf' | 'sf' | '3rd' | 'final'
export type MatchStatus = 'scheduled' | 'live' | 'finished'

export interface User {
  id: number
  name: string
  is_admin: number
  created_at: string
}

export interface Match {
  id: number
  stage: Stage
  group_name: string | null
  match_number: number
  home_team: string
  away_team: string
  home_score: number | null
  away_score: number | null
  home_penalties: number | null
  away_penalties: number | null
  kickoff: string
  venue: string | null
  status: MatchStatus
}

export interface Prediction {
  id: number
  user_id: number
  match_id: number
  predicted_home_score: number
  predicted_away_score: number
  points: number
  created_at: string
}

export interface MatchWithPrediction extends Match {
  user_prediction?: Prediction
}

export interface LeaderboardEntry {
  user_id: number
  name: string
  total_points: number
  correct_results: number
  exact_scores: number
  predictions_made: number
}

export const STAGE_LABELS: Record<Stage, string> = {
  group: 'Group Stage',
  r32: 'Round of 32',
  r16: 'Round of 16',
  qf: 'Quarter-finals',
  sf: 'Semi-finals',
  '3rd': 'Third Place',
  final: 'Final',
}

export const TEAM_FLAGS: Record<string, string> = {
  'United States': '🇺🇸',
  'Canada': '🇨🇦',
  'Mexico': '🇲🇽',
  'Argentina': '🇦🇷',
  'Brazil': '🇧🇷',
  'Germany': '🇩🇪',
  'France': '🇫🇷',
  'Spain': '🇪🇸',
  'England': '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  'Portugal': '🇵🇹',
  'Netherlands': '🇳🇱',
  'Belgium': '🇧🇪',
  'Croatia': '🇭🇷',
  'Switzerland': '🇨🇭',
  'Denmark': '🇩🇰',
  'Austria': '🇦🇹',
  'Serbia': '🇷🇸',
  'Czech Republic': '🇨🇿',
  'Slovakia': '🇸🇰',
  'Turkey': '🇹🇷',
  'Romania': '🇷🇴',
  'Japan': '🇯🇵',
  'South Korea': '🇰🇷',
  'Iran': '🇮🇷',
  'Saudi Arabia': '🇸🇦',
  'Australia': '🇦🇺',
  'Iraq': '🇮🇶',
  'Jordan': '🇯🇴',
  'Uzbekistan': '🇺🇿',
  'Indonesia': '🇮🇩',
  'Morocco': '🇲🇦',
  'Senegal': '🇸🇳',
  'Nigeria': '🇳🇬',
  'South Africa': '🇿🇦',
  'Egypt': '🇪🇬',
  'Cameroon': '🇨🇲',
  'Tunisia': '🇹🇳',
  'Algeria': '🇩🇿',
  'Ivory Coast': '🇨🇮',
  'Mali': '🇲🇱',
  'Uruguay': '🇺🇾',
  'Ecuador': '🇪🇨',
  'Colombia': '🇨🇴',
  'Venezuela': '🇻🇪',
  'Paraguay': '🇵🇾',
  'Panama': '🇵🇦',
  'Jamaica': '🇯🇲',
  'Honduras': '🇭🇳',
  'New Zealand': '🇳🇿',
  'TBD': '🏳️',
}

export function getFlag(team: string): string {
  return TEAM_FLAGS[team] ?? '🏳️'
}
