'use client'

import { useEffect, useState, useCallback } from 'react'
import { Match, STAGE_LABELS, getFlag } from '@/lib/types'

const ADMIN_PASSWORD_KEY = 'admin_password'

export default function AdminPage() {
  const [password, setPassword] = useState('')
  const [authed, setAuthed] = useState(false)
  const [matches, setMatches] = useState<Match[]>([])
  const [editing, setEditing] = useState<number | null>(null)
  const [form, setForm] = useState<Partial<Match>>({})
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [stageFilter, setStageFilter] = useState('group')

  useEffect(() => {
    const saved = sessionStorage.getItem(ADMIN_PASSWORD_KEY)
    if (saved) { setPassword(saved); setAuthed(true) }
  }, [])

  const loadMatches = useCallback(async () => {
    const res = await fetch(`/api/matches?stage=${stageFilter}`)
    const data = await res.json()
    setMatches(data.matches)
  }, [stageFilter])

  useEffect(() => { if (authed) loadMatches() }, [authed, loadMatches])

  function handleAuth(e: React.FormEvent) {
    e.preventDefault()
    sessionStorage.setItem(ADMIN_PASSWORD_KEY, password)
    setAuthed(true)
  }

  function startEdit(match: Match) {
    setEditing(match.id)
    setForm({
      home_team: match.home_team,
      away_team: match.away_team,
      home_score: match.home_score ?? undefined,
      away_score: match.away_score ?? undefined,
      status: match.status,
      kickoff: match.kickoff,
      venue: match.venue ?? undefined,
    })
    setMsg('')
  }

  async function saveMatch(matchId: number) {
    setSaving(true)
    setMsg('')
    const res = await fetch(`/api/admin/matches/${matchId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': password,
      },
      body: JSON.stringify(form),
    })
    const data = await res.json()
    setSaving(false)
    if (!res.ok) {
      setMsg('Error: ' + (data.error ?? 'Unknown'))
    } else {
      setMsg('Saved!')
      setEditing(null)
      loadMatches()
    }
  }

  if (!authed) {
    return (
      <div className="max-w-sm mx-auto mt-16">
        <div className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-2xl p-8 text-center">
          <div className="text-4xl mb-4">🔐</div>
          <h1 className="text-xl font-bold text-white mb-4">Admin Access</h1>
          <form onSubmit={handleAuth} className="space-y-3">
            <input
              type="password"
              placeholder="Admin password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#152338] border border-[#2a4a6b] rounded-xl px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#d4af37]"
            />
            <button
              type="submit"
              className="w-full bg-[#d4af37] text-[#0a1628] font-bold py-3 rounded-xl hover:bg-yellow-400 transition-colors"
            >
              Enter
            </button>
          </form>
          <p className="text-gray-600 text-xs mt-4">
            Default password: <code className="text-gray-500">golazo2026</code>
            <br />Set ADMIN_PASSWORD env var to change it.
          </p>
        </div>
      </div>
    )
  }

  const stages = ['group', 'r32', 'r16', 'qf', 'sf', '3rd', 'final']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white">Admin Panel</h1>
          <p className="text-gray-500 text-sm">Update match results and teams</p>
        </div>
        <button
          onClick={() => { sessionStorage.removeItem(ADMIN_PASSWORD_KEY); setAuthed(false) }}
          className="text-xs text-gray-500 hover:text-gray-300"
        >
          Lock
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {stages.map((s) => (
          <button
            key={s}
            onClick={() => setStageFilter(s)}
            className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
              stageFilter === s
                ? 'bg-[#d4af37] text-[#0a1628]'
                : 'bg-[#0d1f3c] text-gray-400 border border-[#1e3a5f] hover:text-white'
            }`}
          >
            {STAGE_LABELS[s as keyof typeof STAGE_LABELS]}
          </button>
        ))}
      </div>

      {msg && (
        <div className={`px-4 py-2 rounded-lg text-sm ${msg.startsWith('Error') ? 'bg-red-900/30 text-red-400' : 'bg-green-900/30 text-green-400'}`}>
          {msg}
        </div>
      )}

      <div className="space-y-3">
        {matches.map((match) => (
          <div key={match.id} className="bg-[#0d1f3c] border border-[#1e3a5f] rounded-xl p-4">
            {editing === match.id ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-gray-500">Home Team</label>
                    <input
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.home_team ?? ''}
                      onChange={(e) => setForm({ ...form, home_team: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Away Team</label>
                    <input
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.away_team ?? ''}
                      onChange={(e) => setForm({ ...form, away_team: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Home Score</label>
                    <input
                      type="number" min={0}
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.home_score ?? ''}
                      onChange={(e) => setForm({ ...form, home_score: e.target.value === '' ? undefined : Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Away Score</label>
                    <input
                      type="number" min={0}
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.away_score ?? ''}
                      onChange={(e) => setForm({ ...form, away_score: e.target.value === '' ? undefined : Number(e.target.value) })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Status</label>
                    <select
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.status ?? 'scheduled'}
                      onChange={(e) => setForm({ ...form, status: e.target.value as Match['status'] })}
                    >
                      <option value="scheduled">Scheduled</option>
                      <option value="live">Live</option>
                      <option value="finished">Finished</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500">Kickoff (ISO)</label>
                    <input
                      className="w-full bg-[#152338] border border-[#2a4a6b] rounded-lg px-3 py-2 text-white text-sm mt-1 focus:outline-none focus:border-[#d4af37]"
                      value={form.kickoff ?? ''}
                      onChange={(e) => setForm({ ...form, kickoff: e.target.value })}
                    />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <button onClick={() => setEditing(null)} className="text-sm text-gray-500 hover:text-gray-300 px-3 py-1.5">
                    Cancel
                  </button>
                  <button
                    onClick={() => saveMatch(match.id)}
                    disabled={saving}
                    className="bg-[#d4af37] text-[#0a1628] font-bold text-sm px-4 py-1.5 rounded-lg hover:bg-yellow-400 disabled:opacity-50"
                  >
                    {saving ? 'Saving…' : 'Save & Recalc Points'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-xs text-gray-500 w-16">
                    {match.group_name ? `Grp ${match.group_name}` : STAGE_LABELS[match.stage as keyof typeof STAGE_LABELS]}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <span>{getFlag(match.home_team)}</span>
                    <span className="text-white text-sm font-medium">{match.home_team}</span>
                    <span className="text-gray-500 font-bold mx-2">
                      {match.status === 'finished'
                        ? `${match.home_score} – ${match.away_score}`
                        : 'vs'}
                    </span>
                    <span className="text-white text-sm font-medium">{match.away_team}</span>
                    <span>{getFlag(match.away_team)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    match.status === 'finished' ? 'bg-green-900/40 text-green-400' :
                    match.status === 'live' ? 'bg-yellow-900/40 text-yellow-400' :
                    'bg-gray-800 text-gray-500'
                  }`}>
                    {match.status}
                  </span>
                  <button
                    onClick={() => startEdit(match)}
                    className="text-xs text-[#d4af37] hover:underline px-2 py-1"
                  >
                    Edit
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
