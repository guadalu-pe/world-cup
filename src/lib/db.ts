import { sql, db } from '@vercel/postgres'
import { calcPoints } from './scoring'

// ─── Schema ────────────────────────────────────────────────────────────────

export async function ensureSchema() {
  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      image TEXT,
      is_admin INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS matches (
      id SERIAL PRIMARY KEY,
      stage TEXT NOT NULL,
      group_name TEXT,
      match_number INTEGER NOT NULL UNIQUE,
      home_team TEXT NOT NULL,
      away_team TEXT NOT NULL,
      home_score INTEGER,
      away_score INTEGER,
      home_penalties INTEGER,
      away_penalties INTEGER,
      kickoff TEXT NOT NULL,
      venue TEXT,
      status TEXT DEFAULT 'scheduled'
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS predictions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      predicted_home_score INTEGER NOT NULL,
      predicted_away_score INTEGER NOT NULL,
      points INTEGER DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW(),
      UNIQUE(user_id, match_id)
    )
  `

  const { rows } = await sql`SELECT COUNT(*) AS c FROM matches`
  if (Number(rows[0].c) === 0) await seedMatches()
}

// ─── Recalculate points ───────────────────────────────────────────────────

export async function recalcPredictions(matchId: number) {
  const { rows } = await sql`SELECT home_score, away_score FROM matches WHERE id = ${matchId}`
  const match = rows[0]
  if (!match || match.home_score === null || match.away_score === null) return

  const { rows: preds } = await sql`
    SELECT id, predicted_home_score, predicted_away_score FROM predictions WHERE match_id = ${matchId}
  `
  for (const p of preds) {
    const pts = calcPoints(match.home_score, match.away_score, p.predicted_home_score, p.predicted_away_score)
    await sql`UPDATE predictions SET points = ${pts} WHERE id = ${p.id}`
  }
}

// ─── Seed ─────────────────────────────────────────────────────────────────

type GroupDef = [string, string, string, string]

const GROUPS: Record<string, GroupDef> = {
  A: ['United States', 'Uruguay', 'South Africa', 'Japan'],
  B: ['Canada', 'Morocco', 'Belgium', 'Iran'],
  C: ['Mexico', 'Germany', 'South Korea', 'Ecuador'],
  D: ['France', 'Panama', 'Nigeria', 'Serbia'],
  E: ['Spain', 'Brazil', 'Egypt', 'Croatia'],
  F: ['Argentina', 'England', 'Cameroon', 'Slovakia'],
  G: ['Portugal', 'Colombia', 'Tunisia', 'Czech Republic'],
  H: ['Netherlands', 'Jamaica', 'Senegal', 'Austria'],
  I: ['Honduras', 'Denmark', 'Saudi Arabia', 'Uzbekistan'],
  J: ['Switzerland', 'Venezuela', 'Algeria', 'Australia'],
  K: ['Turkey', 'Mali', 'Iraq', 'Indonesia'],
  L: ['Jordan', 'Paraguay', 'Romania', 'New Zealand'],
}

const GROUP_PAIRS: [number, number][] = [
  [0, 1], [2, 3],
  [0, 2], [1, 3],
  [0, 3], [1, 2],
]

function groupKickoff(groupIndex: number, matchday: number): string {
  const baseDay = groupIndex < 4 ? 0 : groupIndex < 8 ? 1 : 2
  const mdOffsets = [0, 7, 14]
  const day = 1 + baseDay + mdOffsets[matchday] + Math.floor(groupIndex / 4)
  const date = new Date('2026-06-12')
  date.setDate(date.getDate() + day - 1)
  const hours = matchday === 2 ? 15 : [12, 15, 18, 21][groupIndex % 4]
  return `${date.toISOString().slice(0, 10)}T${String(hours).padStart(2, '0')}:00:00`
}

interface MatchSeed {
  stage: string; group_name: string | null; match_number: number
  home_team: string; away_team: string; kickoff: string
}

function generateMatches(): MatchSeed[] {
  const matches: MatchSeed[] = []
  let num = 1

  const groupKeys = Object.keys(GROUPS)
  for (let gi = 0; gi < groupKeys.length; gi++) {
    const grp = groupKeys[gi]
    const teams = GROUPS[grp as keyof typeof GROUPS]
    for (let md = 0; md < 3; md++) {
      const pair1 = GROUP_PAIRS[md * 2]
      const pair2 = GROUP_PAIRS[md * 2 + 1]
      const kickoff = groupKickoff(gi, md)
      matches.push({ stage: 'group', group_name: grp, match_number: num++, home_team: teams[pair1[0]], away_team: teams[pair1[1]], kickoff })
      matches.push({ stage: 'group', group_name: grp, match_number: num++, home_team: teams[pair2[0]], away_team: teams[pair2[1]], kickoff })
    }
  }

  const knockoutRounds = [
    { stage: 'r32', count: 16, startDate: '2026-07-06' },
    { stage: 'r16', count: 8, startDate: '2026-07-15' },
    { stage: 'qf', count: 4, startDate: '2026-07-22' },
    { stage: 'sf', count: 2, startDate: '2026-07-26' },
    { stage: '3rd', count: 1, startDate: '2026-07-30' },
    { stage: 'final', count: 1, startDate: '2026-08-02' },
  ]

  for (const round of knockoutRounds) {
    for (let i = 0; i < round.count; i++) {
      const date = new Date(round.startDate)
      date.setDate(date.getDate() + Math.floor(i / 2))
      matches.push({ stage: round.stage, group_name: null, match_number: num++, home_team: 'TBD', away_team: 'TBD', kickoff: date.toISOString().slice(0, 10) + 'T18:00:00' })
    }
  }

  return matches
}

async function seedMatches() {
  const matches = generateMatches()
  const client = await db.connect()
  try {
    await client.query('BEGIN')
    for (const m of matches) {
      await client.query(
        `INSERT INTO matches (stage, group_name, match_number, home_team, away_team, kickoff, status)
         VALUES ($1, $2, $3, $4, $5, $6, 'scheduled')
         ON CONFLICT (match_number) DO NOTHING`,
        [m.stage, m.group_name, m.match_number, m.home_team, m.away_team, m.kickoff]
      )
    }
    await client.query('COMMIT')
  } catch (e) {
    await client.query('ROLLBACK')
    throw e
  } finally {
    client.release()
  }
}
