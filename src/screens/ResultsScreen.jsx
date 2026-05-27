import { useState } from 'react'
import { MessageSquare, RotateCcw, ChevronRight, History, Sparkles, Loader2, LogOut } from 'lucide-react'
import { useRoom } from '../hooks/useRoom'
import { resetVotes, completeStory, setDiscussion, removeParticipant } from '../lib/rooms'

function Confetti() {
  const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#3b82f6']
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    color: colors[i % colors.length],
    left: Math.random() * 100,
    delay: Math.random() * 1.5,
    duration: 2 + Math.random() * 2,
    size: 6 + Math.random() * 8,
  }))
  return (
    <div className="fixed inset-0 pointer-events-none z-50 overflow-hidden">
      {pieces.map(p => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.left}%`, top: '-20px',
            width: p.size, height: p.size,
            backgroundColor: p.color,
            borderRadius: Math.random() > 0.5 ? '50%' : '2px',
            animation: `fall ${p.duration}s ${p.delay}s linear forwards`,
          }}
        />
      ))}
      <style>{`@keyframes fall { to { transform: translateY(110vh) rotate(720deg); opacity: 0; } }`}</style>
    </div>
  )
}

function isVoter(role) {
  return role === 'owner' || role === 'moderator' || role === 'participant'
}

export default function ResultsScreen({ roomId, onNavigate }) {
  const { room, loading, error, userId, me, participantsList } = useRoom(roomId)
  const [actionLoading, setActionLoading] = useState(false)

  // Discussion highlights come from Firestore – visible to all clients
  const highlighted = room?.discussion ?? { low: null, high: null }
  const discussionMode = !!(highlighted.low || highlighted.high)

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 size={32} className="animate-spin text-indigo-400" />
    </div>
  )
  if (error) return (
    <div className="min-h-screen flex items-center justify-center text-rose-400">{error}</div>
  )

  const voters = participantsList.filter(p => isVoter(p.role) && p.card)

  // Vote distribution
  const voteDistribution = voters.reduce((acc, p) => {
    acc[p.card] = (acc[p.card] || 0) + 1
    return acc
  }, {})

  const sortedCards = Object.entries(voteDistribution).sort((a, b) => {
    const numA = isNaN(a[0]) ? 999 : parseInt(a[0])
    const numB = isNaN(b[0]) ? 999 : parseInt(b[0])
    return numA - numB
  })

  const numericVotes = voters.filter(p => !isNaN(p.card)).map(p => parseFloat(p.card))
  const avg = numericVotes.length
    ? (numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length).toFixed(1)
    : '–'

  const allSame = new Set(voters.map(p => p.card)).size === 1 && voters.length > 1
  const mostCommon = sortedCards.sort((a, b) => b[1] - a[1])[0]?.[0] ?? '–'

  const handleDiscussion = async () => {
    const numVoters = voters.filter(p => !isNaN(p.card))
    if (numVoters.length < 2) return
    const sorted = [...numVoters].sort((a, b) => parseFloat(a.card) - parseFloat(b.card))
    const lowCard  = sorted[0].card
    const highCard = sorted[sorted.length - 1].card
    const lowPool  = numVoters.filter(p => p.card === lowCard)
    const highPool = numVoters.filter(p => p.card === highCard)
    const lowId    = lowPool[Math.floor(Math.random() * lowPool.length)].id
    const highId   = highPool[Math.floor(Math.random() * highPool.length)].id
    await setDiscussion(roomId, lowId, highId)
    // All clients see the update automatically via Firestore
  }

  const handleRevote = async () => {
    setActionLoading(true)
    await resetVotes(roomId)
    // Navigation happens automatically via App.jsx phase watcher (resetVotes sets phase: 'voting')
  }

  const handleNextStory = async () => {
    setActionLoading(true)
    await completeStory(roomId, { title: room.currentStory, result: mostCommon })
    // Navigation happens automatically via App.jsx phase watcher (completeStory sets phase: 'lobby')
  }

  const isModLike = me?.role === 'owner' || me?.role === 'owner-no-vote' || me?.role === 'moderator' || me?.role === 'moderator-no-vote'


  return (
    <div className="min-h-screen flex flex-col">
      {allSame && <Confetti />}

      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-[#3f3f60] bg-[#1e1e2e]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">PP</span>
          </div>
          <div>
            <h1 className="text-white font-semibold text-sm">{room?.name}</h1>
            <p className="text-emerald-400 text-xs font-medium">Ergebnis</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('history')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8888aa] hover:text-white hover:bg-[#2a2a3e] transition-all cursor-pointer"
          >
            <History size={14} />
            Story History
          </button>
          <button
            onClick={async () => { await removeParticipant(roomId, userId); onNavigate('home') }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
          >
            <LogOut size={14} />
            Verlassen
          </button>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar – revealed cards */}
        <aside className="w-64 border-r border-[#3f3f60] bg-[#1a1a2e] p-4 flex flex-col gap-3">
          <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider mb-1">Abgegebene Karten</h2>
          {participantsList.map(p => {
            const isLow  = highlighted.low  === p.id
            const isHigh = highlighted.high === p.id
            const isSpec = !isVoter(p.role)
            return (
              <div
                key={p.id}
                className={`flex items-center gap-2.5 p-2 rounded-xl transition-all ${
                  isLow  ? 'bg-amber-500/10 border border-amber-500/40' :
                  isHigh ? 'bg-rose-500/10 border border-rose-500/40' :
                  'border border-transparent'
                }`}
              >
                <div className="w-8 h-8 rounded-full bg-[#2a2a3e] flex items-center justify-center text-sm font-medium text-white flex-shrink-0">
                  {p.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-white text-sm truncate">{p.name}{p.id === userId ? ' (Du)' : ''}</p>
                  {isLow  && <p className="text-amber-400 text-xs">💬 Niedrigster Wert</p>}
                  {isHigh && <p className="text-rose-400 text-xs">💬 Höchster Wert</p>}
                </div>
                {isSpec ? (
                  <span className="text-[#555577] text-xs flex-shrink-0">Zuschauer</span>
                ) : (
                  <div className={`w-10 h-14 rounded-xl font-bold text-lg flex items-center justify-center shadow-md flex-shrink-0 ${
                    isLow  ? 'bg-amber-500 text-white' :
                    isHigh ? 'bg-rose-500 text-white' :
                    'bg-indigo-500 text-white'
                  }`}>
                    {p.card ?? '–'}
                  </div>
                )}
              </div>
            )
          })}
        </aside>

        {/* Main */}
        <main className="flex-1 p-8 flex flex-col gap-6 overflow-y-auto">
          {/* Story + stats */}
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-xs text-[#8888aa] mb-1">Story</p>
              <h2 className="text-2xl font-bold text-white">{room?.currentStory}</h2>
            </div>
            <div className="flex gap-4">
              <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl px-6 py-4 text-center">
                <p className="text-[#8888aa] text-xs mb-1">Durchschnitt</p>
                <p className="text-3xl font-black text-white">{avg}</p>
              </div>
              <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl px-6 py-4 text-center">
                <p className="text-[#8888aa] text-xs mb-1">Häufigste Karte</p>
                <p className="text-3xl font-black text-indigo-400">{mostCommon}</p>
              </div>
            </div>
          </div>

          {/* All same banner */}
          {allSame && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl px-6 py-4 flex items-center gap-3">
              <Sparkles className="text-emerald-400" size={24} />
              <div>
                <p className="text-emerald-400 font-semibold">Alle einig! 🎉</p>
                <p className="text-[#8888aa] text-sm">Das Team ist sich einig – keine Diskussion nötig.</p>
              </div>
            </div>
          )}

          {/* Card distribution */}
          <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl p-6">
            <h3 className="text-sm font-semibold text-[#8888aa] uppercase tracking-wider mb-4">Kartenverteilung</h3>
            <div className="flex flex-wrap gap-3">
              {sortedCards.map(([card, count]) => (
                <div key={card} className="flex flex-col items-center gap-2">
                  <div className="w-14 h-20 bg-[#2a2a3e] border-2 border-indigo-500/50 rounded-xl flex items-center justify-center text-white font-bold text-xl shadow-lg shadow-indigo-500/10">
                    {card}
                  </div>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: count }).map((_, i) => (
                      <div key={i} className="w-2 h-2 rounded-full bg-indigo-400" />
                    ))}
                  </div>
                  <span className="text-[#8888aa] text-xs tabular-nums">{count}×</span>
                </div>
              ))}
            </div>
          </div>

          {/* Discussion info */}
          {discussionMode && (
            <div className="bg-[#2a2a3e] border border-indigo-500/30 rounded-2xl px-6 py-4 flex items-start gap-3">
              <MessageSquare className="text-indigo-400 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-white font-semibold mb-1">Diskussionsrunde</p>
                <p className="text-[#8888aa] text-sm">
                  <span className="text-amber-400 font-medium">
                    {participantsList.find(p => p.id === highlighted.low)?.name}
                  </span> (niedrigster Wert) und{' '}
                  <span className="text-rose-400 font-medium">
                    {participantsList.find(p => p.id === highlighted.high)?.name}
                  </span> (höchster Wert) sollen ihre Einschätzung begründen.
                </p>
              </div>
            </div>
          )}

          {/* Action buttons – only mod/owner */}
          {isModLike && (
            <div className="flex gap-3 flex-wrap">
              <button
                onClick={handleDiscussion}
                className="flex items-center gap-2 bg-[#2a2a3e] hover:bg-[#313150] border border-[#3f3f60] text-white font-medium px-5 py-3 rounded-xl transition-all cursor-pointer"
              >
                <MessageSquare size={18} className="text-indigo-400" />
                Diskussion
              </button>
              <button
                onClick={handleRevote}
                disabled={actionLoading}
                className="flex items-center gap-2 bg-[#2a2a3e] hover:bg-[#313150] border border-[#3f3f60] text-white font-medium px-5 py-3 rounded-xl transition-all cursor-pointer disabled:opacity-40"
              >
                <RotateCcw size={18} className="text-amber-400" />
                Erneut schätzen
              </button>
              <button
                onClick={handleNextStory}
                disabled={actionLoading}
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 text-white font-semibold px-5 py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/20 cursor-pointer disabled:opacity-40"
              >
                {actionLoading ? <Loader2 size={18} className="animate-spin" /> : null}
                Nächste Story
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
