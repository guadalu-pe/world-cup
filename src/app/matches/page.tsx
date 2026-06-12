'use client'

import { useEffect, useState, useCallback } from 'react'
import MatchCard from '@/components/MatchCard'
import { Match, Prediction, STAGE_LABELS, Stage } from '@/lib/types'

type MatchWithPred = Match & { user_prediction?: Prediction | null }

const STAGES: { key: string; label: string }[] = [
  { key: 'group', label: 'Group Stage' },
  { key: 'r32', label: 'Round of 32' },
  { key: 'r16', label: 'Round of 16' },
  { key: 'qf', label: 'Quarter-finals' },
  { key: 'sf', label: 'Semi-finals' },
  { key: '3rd', label: '3rd Place' },
  { key: 'final', label: 'Final' },
]

export default function MatchesPage() {
  const [matches, setMatches] = useState<MatchWithPred[]>([])
  const [stage, setStage] = useState('group')
  const [groupFilter, setGroupFilter] = useState<string>('all')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch(`/api/matches?stage=${stage}`, { cache: 'no-store' })
    const data = await res.json()
    setMatches(data.matches)
    setLoading(false)
  }, [stage])

  useEffect(() => { load() }, [load])

  const groups = stage === 'group'
    ? ['all', ...Array.from(new Set(matches.map((m) => m.group_name).filter(Boolean))) as string[]]
    : []

  const filtered = stage === 'group' && groupFilter !== 'all'
    ? matches.filter((m) => m.group_name === groupFilter)
    : matches

  // Group by group_name for group stage
  const byGroup = stage === 'group'
    ? filtered.reduce<Record<string, MatchWithPred[]>>((acc, m) => {
        const key = m.group_name ?? 'Other'
        if (!acc[key]) acc[key] = []
        acc[key].push(m)
        return acc
      }, {})
    : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white mb-1">Matches</h1>
        <p className="text-gray-500 text-sm">Lock in your predictions before kickoff.</p>
      </div>

      {/* Stage tabs */}
      <div className="flex flex-wrap gap-2">
        {STAGES.map((s) => (
          <button
            key={s.key}
            onClick={() => { setStage(s.key); setGroupFilter('all') }}
            className={`px-4 py-1.5 rounded-full text-sm font-semibold transition-colors ${
              stage === s.key
                ? 'bg-[#d4af37] text-[#0a1628]'
                : 'bg-[#0d1f3c] text-gray-400 hover:text-white border border-[#1e3a5f]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* Group filter (only for group stage) */}
      {stage === 'group' && groups.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {groups.map((g) => (
            <button
              key={g}
              onClick={() => setGroupFilter(g)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                groupFilter === g
                  ? 'bg-[#1e3a5f] text-white'
                  : 'text-gray-500 hover:text-gray-300'
              }`}
            >
              {g === 'all' ? 'All Groups' : `Group ${g}`}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="text-center text-gray-500 py-12">Loading…</div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-gray-500 py-12">No matches found</div>
      ) : byGroup ? (
        Object.entries(byGroup)
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([grp, grpMatches]) => (
            <div key={grp}>
              <h2 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-3">
                Group {grp}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {grpMatches.map((m) => (
                  <MatchCard key={m.id} match={m} onPredicted={load} />
                ))}
              </div>
            </div>
          ))
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((m) => (
            <MatchCard key={m.id} match={m} onPredicted={load} />
          ))}
        </div>
      )}
    </div>
  )
}
