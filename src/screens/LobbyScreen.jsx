import { useState, useEffect } from 'react'
import { Copy, Check, Crown, Shield, Eye, User, ChevronDown, History, Play, Loader2, LogOut, UserMinus } from 'lucide-react'
import { useRoom } from '../hooks/useRoom'
import { updateParticipantRole, setRoomPhase, getOrCreateUserId, removeParticipant } from '../lib/rooms'

const ROLE_META = {
  owner:               { label: 'Owner',                icon: Crown,  color: 'text-yellow-400', votes: true  },
  'owner-no-vote':     { label: 'Owner (ohne Vote)',    icon: Crown,  color: 'text-yellow-400', votes: false },
  moderator:           { label: 'Moderator',            icon: Shield, color: 'text-indigo-400', votes: true  },
  'moderator-no-vote': { label: 'Moderator (ohne Vote)',icon: Shield, color: 'text-indigo-400', votes: false },
  participant:         { label: 'Teilnehmer',           icon: User,   color: 'text-emerald-400',votes: true  },
  spectator:           { label: 'Zuschauer',            icon: Eye,    color: 'text-[#8888aa]',  votes: false },
}

const ROLE_OPTIONS = {
  owner:       ['owner', 'owner-no-vote'],
  moderator:   ['moderator', 'moderator-no-vote', 'participant', 'spectator'],
  participant: ['participant', 'spectator'],
  spectator:   ['participant', 'spectator'],
}

const DECK_LABELS = {
  fibonacci: '0, 1, 2, 3, 5, 8, 13, 21, 34, ?, ∞',
  tshirt:    'XS, S, M, L, XL, XXL',
  linear:    '1, 2, 3, 4, 5, 6, 7, 8, 9, 10',
}

export default function LobbyScreen({ roomId, onNavigate }) {
  const { room, loading, error, userId, me, participantsList } = useRoom(roomId)
  const [copied, setCopied] = useState(false)
  const [storyTitle, setStoryTitle] = useState('')
  const [openRoleMenu, setOpenRoleMenu] = useState(null)
  const [starting, setStarting] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(roomId).catch(() => {})
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleRoleChange = async (targetUserId, newRole) => {
    setOpenRoleMenu(null)
    await updateParticipantRole(roomId, targetUserId, newRole)
  }

  const handleRemove = async (targetUserId) => {
    setOpenRoleMenu(null)
    await removeParticipant(roomId, targetUserId)
    // Removed user gets navigated to home automatically via App.jsx watcher
  }

  const handleLeave = async () => {
    await removeParticipant(roomId, userId)
    onNavigate('home')
  }

  const handleStart = async () => {
    if (!storyTitle.trim()) return
    setStarting(true)
    await setRoomPhase(roomId, 'voting', storyTitle.trim())
    // Navigation happens automatically via App.jsx phase watcher
  }

  const isOwnerLike = me?.role === 'owner' || me?.role === 'owner-no-vote'
  const isModLike   = isOwnerLike || me?.role === 'moderator' || me?.role === 'moderator-no-vote'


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
            <p className="text-[#8888aa] text-xs">Warte auf Teilnehmer…</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('history')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-[#8888aa] hover:text-white hover:bg-[#2a2a3e] transition-all cursor-pointer"
          >
            <History size={14} />
            History
          </button>
          <button
            onClick={handleLeave}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-all cursor-pointer"
          >
            <LogOut size={14} />
            Verlassen
          </button>
          <div className="flex items-center gap-2 bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-3 py-2">
            <span className="text-[#8888aa] text-xs">Raum-ID:</span>
            <span className="text-white font-mono font-semibold text-sm tracking-widest">{roomId}</span>
            <button onClick={handleCopy} className="ml-1 text-[#8888aa] hover:text-white transition-colors cursor-pointer">
              {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        {/* Sidebar */}
        <aside className="w-72 border-r border-[#3f3f60] bg-[#1a1a2e] p-4 flex flex-col gap-4">
          <h2 className="text-xs font-semibold text-[#8888aa] uppercase tracking-wider">
            Teilnehmer ({participantsList.length})
          </h2>

          <div className="flex flex-col gap-2">
            {participantsList.map(p => {
              const meta = ROLE_META[p.role] ?? ROLE_META.participant
              const isMe = p.id === userId
              const baseRole = p.role?.replace('-no-vote', '') ?? 'participant'
              const canEdit = isOwnerLike && (isMe || !p.role?.startsWith('owner'))
              const options = isMe && isOwnerLike
                ? ROLE_OPTIONS['owner']
                : isOwnerLike
                  ? ROLE_OPTIONS['moderator']
                  : ROLE_OPTIONS[baseRole] ?? ['participant', 'spectator']

              return (
                <div key={p.id} className="flex items-center justify-between group">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-[#2a2a3e] flex items-center justify-center text-sm font-medium text-white">
                      {p.name.charAt(0)}
                    </div>
                    <div>
                      <p className="text-white text-sm font-medium">{p.name}{isMe ? ' (Du)' : ''}</p>
                      <p className={`text-xs ${meta.color}`}>{meta.label}</p>
                    </div>
                  </div>

                  {canEdit && (
                    <div className="relative">
                      <button
                        onClick={() => setOpenRoleMenu(openRoleMenu === p.id ? null : p.id)}
                        className="opacity-0 group-hover:opacity-100 p-1 rounded-lg hover:bg-[#2a2a3e] transition-all text-[#8888aa] hover:text-white cursor-pointer"
                      >
                        <ChevronDown size={14} />
                      </button>
                      {openRoleMenu === p.id && (
                        <div className="absolute right-0 top-full mt-1 w-52 bg-[#2a2a3e] border border-[#3f3f60] rounded-xl overflow-hidden z-20 shadow-xl">
                          {options.map(roleKey => {
                            const roleMeta = ROLE_META[roleKey]
                            const RIcon = roleMeta.icon
                            const isActive = p.role === roleKey
                            return (
                              <button
                                key={roleKey}
                                onClick={() => handleRoleChange(p.id, roleKey)}
                                className={`w-full px-3 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-[#313150] transition-colors cursor-pointer ${isActive ? 'bg-[#313150]' : ''} ${roleMeta.color}`}
                              >
                                <RIcon size={13} />
                                <span className="flex-1">{roleMeta.label}</span>
                                {isActive && <span className="text-[#8888aa] text-xs">✓</span>}
                              </button>
                            )
                          })}
                          {/* Entfernen – nur für andere, nicht für sich selbst */}
                          {!isMe && (
                            <>
                              <div className="border-t border-[#3f3f60] my-1" />
                              <button
                                onClick={() => handleRemove(p.id)}
                                className="w-full px-3 py-2.5 text-left text-sm flex items-center gap-2 hover:bg-rose-500/10 text-rose-400 transition-colors cursor-pointer"
                              >
                                <UserMinus size={13} />
                                <span>Entfernen</span>
                              </button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Deck info */}
          <div className="mt-auto pt-4 border-t border-[#3f3f60]">
            <p className="text-xs text-[#8888aa] mb-2">Schätzmethode</p>
            <div className="bg-[#2a2a3e] rounded-xl px-3 py-2">
              <p className="text-white text-sm font-medium capitalize">{room?.deck}</p>
              <p className="text-[#555577] text-xs mt-0.5">
                {room?.deck === 'custom' ? room.customDeck : DECK_LABELS[room?.deck] ?? ''}
              </p>
            </div>
          </div>
        </aside>

        {/* Main area */}
        <main className="flex-1 flex flex-col items-center justify-center gap-8 p-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-white mb-2">Bereit zum Schätzen?</h2>
            <p className="text-[#8888aa]">Gib eine Story ein und starte die erste Runde</p>
          </div>

          {isModLike ? (
            <>
              <div className="w-full max-w-lg">
                <label className="block text-xs font-medium text-[#8888aa] uppercase tracking-wide mb-2">Story / Ticket</label>
                <input
                  type="text"
                  value={storyTitle}
                  onChange={e => setStoryTitle(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleStart()}
                  placeholder="z.B. USER-123: Passwort zurücksetzen"
                  className="w-full bg-[#1e1e2e] border border-[#3f3f60] rounded-xl px-4 py-3.5 text-white placeholder-[#555577] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all text-lg"
                />
              </div>

              <button
                onClick={handleStart}
                disabled={!storyTitle.trim() || starting}
                className="flex items-center gap-2 bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-8 py-3.5 rounded-xl transition-all shadow-lg shadow-indigo-500/20 text-lg cursor-pointer"
              >
                {starting ? <Loader2 size={18} className="animate-spin" /> : <Play size={18} />}
                {starting ? 'Starte…' : 'Abstimmung starten'}
              </button>
            </>
          ) : (
            <p className="text-[#8888aa]">Warte bis der Moderator eine Story startet…</p>
          )}
        </main>
      </div>
    </div>
  )
}
