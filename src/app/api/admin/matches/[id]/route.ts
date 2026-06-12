import { NextRequest, NextResponse } from 'next/server'
import { sql } from '@vercel/postgres'
import { ensureSchema, recalcPredictions } from '@/lib/db'

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'golazo2026'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (req.headers.get('x-admin-password') !== ADMIN_PASSWORD) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  await ensureSchema()
  const { id } = await params
  const matchId = Number(id)
  const body = await req.json()

  const { rows } = await sql`SELECT id FROM matches WHERE id = ${matchId}`
  if (!rows[0]) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { home_score, away_score, home_team, away_team, status, kickoff, venue } = body

  if (home_team !== undefined)  await sql`UPDATE matches SET home_team  = ${home_team}  WHERE id = ${matchId}`
  if (away_team !== undefined)  await sql`UPDATE matches SET away_team  = ${away_team}  WHERE id = ${matchId}`
  if (home_score !== undefined) await sql`UPDATE matches SET home_score = ${home_score} WHERE id = ${matchId}`
  if (away_score !== undefined) await sql`UPDATE matches SET away_score = ${away_score} WHERE id = ${matchId}`
  if (status !== undefined)     await sql`UPDATE matches SET status     = ${status}     WHERE id = ${matchId}`
  if (kickoff !== undefined)    await sql`UPDATE matches SET kickoff    = ${kickoff}    WHERE id = ${matchId}`
  if (venue !== undefined)      await sql`UPDATE matches SET venue      = ${venue}      WHERE id = ${matchId}`

  if (status === 'finished' || (home_score !== undefined && away_score !== undefined)) {
    await recalcPredictions(matchId)
  }

  return NextResponse.json({ ok: true })
}
