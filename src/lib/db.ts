import Database from 'better-sqlite3'
import path from 'path'
import { calcPoints } from './scoring'

const DB_PATH = path.join(process.cwd(), 'pool.db')

let _db: Database.Database | null = null

export function getDb(): Database.Database {
  if (!_db) {
    _db = new Database(DB_PATH)
    _db.pragma('journal_mode = WAL')
    _db.pragma('foreign_keys = ON')
    initSchema(_db)
    if (!hasMatches(_db)) seedMatches(_db)
  }
  return _db
}

function hasMatches(db: Database.Database): boolean {
  const row = db.prepare('SELECT COUNT(*) as c FROM matches').get() as { c: number }
  return row.c > 0
}

function initSchema(db: Database.Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE,
      image TEXT,
      is_admin INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS matches (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      stage TEXT NOT NULL,
      group_name TEXT,
      match_number INTEGER NOT NULL,
      home_team TEXT NOT NULL,
      away_team TEXT NOT NULL,
      home_score INTEGER,
      away_score INTEGER,
      home_penalties INTEGER,
      away_penalties INTEGER,
      kickoff TEXT NOT NULL,
      venue TEXT,
      status TEXT DEFAULT 'scheduled'
    );

    CREATE TABLE IF NOT EXISTS predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      match_id INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
      predicted_home_score INTEGER NOT NULL,
      predicted_away_score INTEGER NOT NULL,
      points INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, match_id)
    );
  `)
}

export function recalcPredictions(db: Database.Database, matchId: number) {
  const match = db.prepare('SELECT * FROM matches WHERE id = ?').get(matchId) as {
    home_score: number | null
    away_score: number | null
  }
  if (match.home_score === null || match.away_score === null) return

  const preds = db
    .prepare('SELECT * FROM predictions WHERE match_id = ?')
    .all(matchId) as { id: number; predicted_home_score: number; predicted_away_score: number }[]

  const update = db.prepare('UPDATE predictions SET points = ? WHERE id = ?')
  const tx = db.transaction(() => {
    for (const p of preds) {
      const pts = calcPoints(match.home_score!, match.away_score!, p.predicted_home_score, p.predicted_away_score)
      update.run(pts, p.id)
    }
  })
  tx()
}

// --------------- seed ---------------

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

// Group stage matchdays (each team plays the other 3)
// Match order within a group: 1v2, 3v4, 1v3, 2v4, 1v4, 2v3
const GROUP_PAIRS: [number, number][] = [
  [0, 1], [2, 3],
  [0, 2], [1, 3],
  [0, 3], [1, 2],
]

// Approximate kickoff dates for group stage (June 12 – July 2, 2026)
// 12 groups × 6 matches = 72 matches. ~4 matches/day across 18 days.
function groupKickoff(groupIndex: number, matchday: number): string {
  // Groups A-D: matchday 1 on days 1-3, MD2 on days 7-9, MD3 on days 14-16
  // Groups E-H: offset by 1 day, Groups I-L: offset by 2 days
  const baseDay = groupIndex < 4 ? 0 : groupIndex < 8 ? 1 : 2
  const mdOffsets = [0, 7, 14]
  const day = 1 + baseDay + mdOffsets[matchday] + Math.floor(groupIndex / 4)
  const date = new Date('2026-06-12')
  date.setDate(date.getDate() + day - 1)
  const hours = matchday === 2 ? 15 : [12, 15, 18, 21][groupIndex % 4]
  return `${date.toISOString().slice(0, 10)}T${String(hours).padStart(2, '0')}:00:00`
}

function seedMatches(db: Database.Database) {
  const insert = db.prepare(`
    INSERT INTO matches (stage, group_name, match_number, home_team, away_team, kickoff, venue, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled')
  `)

  const tx = db.transaction(() => {
    let num = 1

    // Group stage
    const groupKeys = Object.keys(GROUPS)
    for (let gi = 0; gi < groupKeys.length; gi++) {
      const grp = groupKeys[gi]
      const teams = GROUPS[grp as keyof typeof GROUPS]
      for (let md = 0; md < 3; md++) {
        const pair1 = GROUP_PAIRS[md * 2]
        const pair2 = GROUP_PAIRS[md * 2 + 1]
        const kickoff1 = groupKickoff(gi, md)
        const kickoff2 = groupKickoff(gi, md) // same day, 3h later approximation
        insert.run('group', grp, num++, teams[pair1[0]], teams[pair1[1]], kickoff1, null)
        insert.run('group', grp, num++, teams[pair2[0]], teams[pair2[1]], kickoff2, null)
      }
    }

    // Knockout stubs (TBD teams filled in by admin or auto-advance logic)
    const knockoutRounds: { stage: string; count: number; startDate: string }[] = [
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
        insert.run(round.stage, null, num++, 'TBD', 'TBD', date.toISOString().slice(0, 10) + 'T18:00:00', null)
      }
    }
  })
  tx()
}
