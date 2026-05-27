import { useState, useEffect } from 'react'
import { Crown, Shield, Eye, User, Clock, ChevronRight, Loader2, LogOut } from 'lucide-react'
import { useRoom } from '../hooks/useRoom'
import { submitVote, setRoomPhase, removeParticipant } from '../lib/rooms'

const DECKS = {
  fibonacci: ['0', '1', '2', '3', '5', '8', '13', '21', '34', '?', '∞'],
  tshirt:    ['XS', 'S', 'M', 'L', 'XL', 'XXL', '?'],
  linear:    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '?'],
}

const ROLE_ICONS  = { owner: Crown, 'owner-no-vote': Crown, moderator: Shield, 'moderator-no-vote': Shield, spectator: Eye, participant: User }
const ROLE_COLORS = { owner: 'text-yellow-400', 'owner-no-vote': 'text-yellow-400', moderator: 'text-indigo-400', 'moderator-no-vote': 'text-indigo-400', participant: 'text-emerald-400', spectator: 'text-[#8888aa]' }

function isVoter(role) {
  return role === 'owner' || role === 'moderator' || role === 'participant'
}

export default function VotingScreen({ roomId, onNavigate }) {
  const { room, loading, error, userId, me, participantsList } = useRoom(roomId)
  const [selectedCard, setSelectedCard] = useState(null)
  const [countdown, setCountdown] = useState(null)
  const [revealing, setRevealing] = useState(false)

  const cards = room?.deck === 'custom'
    ? [...(room.customDeck || '').split(',').map(s => s.trim()).filter(Boolean), '?']
    : DECKS[room?.deck] ?? DECKS.fibonacci

  const voters = participantsList.filter(p => isVoter(p.role))
  const votedCount = voters.filter(p => p.voted).length
  const allVoted = voters.length > 0 && votedCount === voters.length

  const isModLike = me?.role === 'owner' || me?.role === 'owner-no-vote' || me?.role === 'moderator' || me?.role === 'moderator-no-vote'
  const iAmVoter  = isVoter(me?.role)

  const handleCardSelect = async (card) => {
    if (!iAmVoter) return
    setSelectedCard(card)
    await submitVote(roomId, userId, card)
  }

  const handleReveal = async () => {
    if (revealing) return
    setRevealing(true)
    await setRoomPhase(roomId, 'results')
    // Navigation happens automatically via App.jsx phase watcher
  }

  // Start countdown when all voted
  useEffect(() => {
    if (allVoted && countdown === null) {
      setCountdown(3)
    }
  }, [allVoted])

  useEffect(() => {
    if (countdown === null) return
    if (countdown === 0) {
      // All clients navigate immediately – no waiting for Firestore roundtrip
      onNavigate('results')
      // Only the moderator writes the phase to Firestore (fire-and-forget)
      if (isModLike && !revealing) handleReveal()
      return
    }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [countdown])


  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 size={32} className="animate-spin text-indigo-400" />
    </div>
  )

  if (error) return (
    <div className="min-h-screen flex items-center justify-center text-rose-400">{error}</div>
  )

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-[#3f3f60] bg-[#1e1e2e]">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">PP</span>
          </div>
          <div>
            <h1 className="text-white font-semibold text-sm">{room?.name}</h1>
            <div className="flex items-center gap-1 text-[#8888aa] text-xs">
              <Clock size={11} />
              <span>Abstimmung läuft</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={async () => { await removeParticipant(roomId, userId); onNavigate('home') }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
          >
            <LogOut size={14} />
            Verlassen
          </button>
          <div className="bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-3 py-1.5">
            <span className="text-[#8888aa] text-xs font-mono">{roomId}</span>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-64 border-r border-[#3f3f60] bg-[#1a1a2e] p-4 flex flex-col gap-3">
          <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider mb-1">
            Abstimmung ({votedCount}/{voters.length})
          </h2>
          {participantsList.map(p => {
            const Icon = ROLE_ICONS[p.role] ?? User
            const isSpectator = !isVoter(p.role)
            const hasVoted = p.voted
            return (
              <div key={p.id} className="flex items-center gap-2.5">
                <div className="relative">
                  <div className="w-8 h-8 rounded-full bg-[#2a2a3e] flex items-center justify-center text-sm font-medium text-white">
                    {p.name.charAt(0)}
                  </div>
                  {!isSpectator && (
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-[#1a1a2e] ${hasVoted ? 'bg-emerald-400' : 'bg-[#3f3f60]'}`} />
                  )}
                </div>
                <div className="flex-1">
                  <p className="text-white text-sm">{p.name}{p.id === userId ? ' (Du)' : ''}</p>
                  <p className={`text-xs ${ROLE_COLORS[p.role] ?? 'text-[#8888aa]'}`}>
                    {isSpectator ? 'Zuschauer' : hasVoted ? '✓ Abgestimmt' : 'Wählt…'}
                  </p>
                </div>
                {!isSpectator && hasVoted && (
                  <div className="w-7 h-9 bg-indigo-500 rounded-md flex items-center justify-center shadow-sm flex-shrink-0">
                    <span className="text-white text-[8px] font-bold">?</span>
                  </div>
                )}
              </div>
            )
          })}
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col items-center gap-8 p-8">
          {/* Story */}
          <div className="w-full max-w-2xl bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl px-6 py-4">
            <p className="text-xs text-[#8888aa] mb-1">Aktuelle Story</p>
            <h2 className="text-xl font-bold text-white">{room?.currentStory}</h2>
          </div>

          {/* Progress bar */}
          <div className="w-full max-w-2xl flex items-center gap-3">
            <div className="flex-1 h-2 bg-[#2a2a3e] rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all duration-500"
                style={{ width: voters.length ? `${(votedCount / voters.length) * 100}%` : '0%' }}
              />
            </div>
            <span className="text-[#8888aa] text-sm tabular-nums">{votedCount}/{voters.length}</span>
          </div>

          {/* Countdown overlay */}
          {countdown !== null && countdown > 0 && (
            <div className="fixed inset-0 bg-[#13131f]/80 backdrop-blur-sm flex items-center justify-center z-50">
              <div className="text-center">
                <div className="text-9xl font-black text-white mb-4 tabular-nums" style={{ textShadow: '0 0 80px rgba(99,102,241,0.8)' }}>
                  {countdown}
                </div>
                <p className="text-[#8888aa] text-xl">Alle haben abgestimmt – Karten werden aufgedeckt!</p>
              </div>
            </div>
          )}

          {/* Cards */}
          {iAmVoter ? (
            <>
              <p className="text-[#8888aa] text-sm">
                {selectedCard ? `Du hast ${selectedCard} gewählt – klick zum Ändern.` : 'Wähle deine Karte'}
              </p>
              <div className="flex flex-wrap justify-center gap-3 max-w-2xl">
                {cards.map(card => (
                  <button
                    key={card}
                    onClick={() => handleCardSelect(card)}
                    className={`
                      relative w-16 h-24 rounded-2xl font-bold text-xl transition-all duration-150 cursor-pointer
                      flex items-center justify-center select-none
                      ${selectedCard === card
                        ? 'bg-indigo-500 text-white scale-110 shadow-xl shadow-indigo-500/40 -translate-y-2 border-2 border-indigo-300'
                        : 'bg-[#2a2a3e] text-white border border-[#3f3f60] hover:border-indigo-500/60 hover:bg-[#313150] hover:-translate-y-1 hover:shadow-lg'
                      }
                    `}
                  >
                    {card}
                    {selectedCard === card && (
                      <div className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-emerald-400 rounded-full flex items-center justify-center">
                        <span className="text-[8px] font-black text-white">✓</span>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center text-[#8888aa]">
              <Eye size={48} className="mx-auto mb-4 opacity-30" />
              <p className="text-lg">Du bist Zuschauer – sitze zurück und beobachte!</p>
            </div>
          )}

          {/* Manual reveal for moderators */}
          {isModLike && !allVoted && (
            <button
              onClick={handleReveal}
              disabled={revealing}
              className="flex items-center gap-2 text-sm text-[#8888aa] hover:text-white border border-[#3f3f60] hover:border-[#8888aa] px-4 py-2 rounded-xl transition-all mt-2 cursor-pointer disabled:opacity-40"
            >
              Karten manuell aufdecken
              <ChevronRight size={14} />
            </button>
          )}
        </main>
      </div>
    </div>
  )
}
