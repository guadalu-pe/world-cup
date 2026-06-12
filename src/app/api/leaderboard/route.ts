import { NextResponse } from 'next/server'
import { getDb } from '@/lib/db'

export async function GET() {
  const db = getDb()

  const rows = db.prepare(`
    SELECT
      u.id AS user_id,
      u.name,
      COALESCE(SUM(p.points), 0) AS total_points,
      COUNT(CASE WHEN p.points > 0 THEN 1 END) AS correct_results,
      COUNT(CASE WHEN p.points = 5 THEN 1 END) AS exact_scores,
      COUNT(p.id) AS predictions_made
    FROM users u
    LEFT JOIN predictions p ON p.user_id = u.id
    GROUP BY u.id, u.name
    ORDER BY total_points DESC, exact_scores DESC, correct_results DESC, u.name
  `).all()

  return NextResponse.json({ leaderboard: rows })
}
