'use client'

import { useState } from 'react'
import { Match, Prediction, STAGE_LABELS, getFlag } from '@/lib/types'

interface MatchCardProps {
  match: Match & { user_prediction?: Prediction | null }
  onPredicted?: () => void
}

function scoreColor(pts: number) {
  if (pts === 5) return 'text-yellow-400'
  if (pts === 2) return 'text-green-400'
  return 'text-red-400'
}

export default function MatchCard({ match, onPredicted }: MatchCardProps) {
  const [homeInput, setHomeInput] = useState<string>(
    match.user_prediction?.predicted_home_score?.toString() ?? ''
  )
  const [awayInput, setAwayInput] = useState<string>(
    match.user_prediction?.predicted_away_score?.toString() ?? ''
  )
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  const kickoff = new Date(match.kickoff)
  const isPast = kickoff <= new Date()
  const isFinished = match.status === 'finished'
  const canPredict = !isPast && match.home_team !== 'TBD' && match.away_team !== 'TBD'
  const hasPrediction = match.user_prediction != null
  const pred = match.user_prediction

  async function submitPrediction(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError('')
    const res = await fetch('/api/predictions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        match_id: match.id,
        home: parseInt(homeInput),
        away: parseInt(awayInput),
      }),
    })
    const data = await res.json()
    setSaving(false)
    if (!res.ok) {
      setError(data.error)
    } else {
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
      onPredicted?.()
    }
  }

  return (
    <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-xl p-4 hover:border-[#2a5a8f] transition-colors">
      {/* Stage + time */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500 uppercase tracking-wider">
          {match.group_name ? `Group ${match.group_name}` : STAGE_LABELS[match.stage as keyof typeof STAGE_LABELS]}
        </span>
        <span className="text-xs text-gray-500">
          {isFinished ? (
            <span className="text-green-500">FT</span>
          ) : isPast ? (
            <span className="text-yellow-500">Live / Upcoming</span>
          ) : (
            kickoff.toLocaleString('en-US', {
              month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
            })
          )}
        </span>
      </div>

      {/* Teams & score */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 text-right">
          <span className="text-2xl">{getFlag(match.home_team)}</span>
          <p className="text-white font-semibold text-sm mt-1 leading-tight">{match.home_team}</p>
        </div>

        <div className="flex flex-col items-center min-w-[80px]">
          {isFinished ? (
            <div className="text-2xl font-black text-white">
              {match.home_score} – {match.away_score}
            </div>
          ) : (
            <div className="text-xl font-bold text-gray-600">vs</div>
          )}
        </div>

        <div className="flex-1 text-left">
          <span className="text-2xl">{getFlag(match.away_team)}</span>
          <p className="text-white font-semibold text-sm mt-1 leading-tight">{match.away_team}</p>
        </div>
      </div>

      {/* Prediction section */}
      <div className="mt-4 pt-3 border-t border-[#1e3a5f]">
        {canPredict ? (
          <form onSubmit={submitPrediction} className="flex items-center gap-2">
            <span className="text-xs text-gray-500 mr-1">Predict:</span>
            <input
              type="number"
              min={0}
              max={20}
              value={homeInput}
              onChange={(e) => setHomeInput(e.target.value)}
              className="w-12 bg-[#152338] border border-[#2a4a6b] rounded-lg p-1.5 text-center text-white text-sm focus:outline-none focus:border-[#d4af37]"
              placeholder="0"
            />
            <span className="text-gray-500 font-bold">–</span>
            <input
              type="number"
              min={0}
              max={20}
              value={awayInput}
              onChange={(e) => setAwayInput(e.target.value)}
              className="w-12 bg-[#152338] border border-[#2a4a6b] rounded-lg p-1.5 text-center text-white text-sm focus:outline-none focus:border-[#d4af37]"
              placeholder="0"
            />
            <button
              type="submit"
              disabled={saving || homeInput === '' || awayInput === ''}
              className="ml-auto text-xs bg-[#d4af37] text-[#0a1628] font-bold px-3 py-1.5 rounded-lg hover:bg-yellow-400 disabled:opacity-50 transition-colors"
            >
              {saving ? '…' : saved ? '✓' : hasPrediction ? 'Update' : 'Lock in'}
            </button>
          </form>
        ) : hasPrediction ? (
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-500">Your pick:</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-300">
                {pred!.predicted_home_score} – {pred!.predicted_away_score}
              </span>
              {isFinished && (
                <span className={`text-xs font-bold ${scoreColor(pred!.points)}`}>
                  {pred!.points === 5 ? '+5 Exact!' : pred!.points === 2 ? '+2 Correct' : '+0'}
                </span>
              )}
            </div>
          </div>
        ) : (
          <p className="text-xs text-gray-600 text-center">
            {match.home_team === 'TBD' ? 'Teams not decided yet' : 'Predictions closed'}
          </p>
        )}
        {error && <p className="text-red-400 text-xs mt-1">{error}</p>}
      </div>
    </div>
  )
}
