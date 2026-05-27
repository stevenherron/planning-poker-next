import { useState } from 'react'
import { Spade, Users, Plus, LogIn, ChevronDown, Loader2 } from 'lucide-react'
import { createRoom, joinRoom, roomExists, generateRoomId, getOrCreateUserId } from '../lib/rooms'

const DECK_OPTIONS = [
  { id: 'fibonacci', label: 'Fibonacci', values: '0, 1, 2, 3, 5, 8, 13, 21, 34, ?, ∞' },
  { id: 'tshirt', label: 'T-Shirt', values: 'XS, S, M, L, XL, XXL' },
  { id: 'linear', label: 'Linear', values: '1, 2, 3, 4, 5, 6, 7, 8, 9, 10' },
  { id: 'custom', label: 'Eigenes Deck', values: 'Selbst definieren' },
]

export default function HomeScreen({ onNavigate }) {
  const [createName, setCreateName] = useState('')
  const [roomName, setRoomName] = useState('')
  const [joinName, setJoinName] = useState('')
  const [roomId, setRoomId] = useState('')
  const [selectedDeck, setSelectedDeck] = useState('fibonacci')
  const [customDeck, setCustomDeck] = useState('')
  const [deckOpen, setDeckOpen] = useState(false)
  const [createLoading, setCreateLoading] = useState(false)
  const [joinLoading, setJoinLoading] = useState(false)
  const [joinError, setJoinError] = useState('')

  const selectedDeckOption = DECK_OPTIONS.find(d => d.id === selectedDeck)

  const handleCreate = async () => {
    if (!createName.trim() || !roomName.trim()) return
    setCreateLoading(true)
    try {
      const id = generateRoomId()
      const userId = getOrCreateUserId()
      await createRoom({
        roomId: id,
        name: roomName.trim(),
        deck: selectedDeck,
        customDeck,
        ownerName: createName.trim(),
        ownerId: userId,
      })
      onNavigate('lobby', { roomId: id })
    } finally {
      setCreateLoading(false)
    }
  }

  const handleJoin = async () => {
    if (!joinName.trim() || !roomId.trim()) return
    setJoinLoading(true)
    setJoinError('')
    try {
      const id = roomId.trim().toUpperCase()
      const exists = await roomExists(id)
      if (!exists) {
        setJoinError('Raum nicht gefunden. Bitte ID prüfen.')
        return
      }
      const userId = getOrCreateUserId()
      await joinRoom(id, { userId, name: joinName.trim() })
      onNavigate('lobby', { roomId: id })
    } finally {
      setJoinLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12">
      {/* Logo */}
      <div className="flex items-center gap-3 mb-10">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/30">
          <Spade size={24} className="text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white leading-tight">Planning Poker</h1>
          <p className="text-sm text-[#8888aa]">Agile Estimation Tool</p>
        </div>
      </div>

      {/* Two cards side by side */}
      <div className="w-full max-w-3xl grid grid-cols-2 gap-5">

        {/* ── Raum erstellen ── */}
        <div className="bg-[#1e1e2e] rounded-2xl border border-[#3f3f60] shadow-2xl flex flex-col">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-[#3f3f60]">
            <Plus size={16} className="text-indigo-400" />
            <span className="text-white font-semibold text-sm">Raum erstellen</span>
          </div>

          <div className="p-6 flex flex-col gap-4 flex-1">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Dein Name</label>
              <input
                type="text"
                value={createName}
                onChange={e => setCreateName(e.target.value)}
                placeholder="z.B. Max"
                className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-white placeholder-[#555577] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Raumname</label>
              <input
                type="text"
                value={roomName}
                onChange={e => setRoomName(e.target.value)}
                placeholder="z.B. Sprint 24"
                className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-white placeholder-[#555577] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Schätzmethode</label>
              <div className="relative">
                <button
                  onClick={() => setDeckOpen(!deckOpen)}
                  className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-left flex items-center justify-between hover:border-indigo-500/50 transition-all cursor-pointer"
                >
                  <div>
                    <span className="text-white font-medium">{selectedDeckOption.label}</span>
                    <span className="text-[#555577] text-xs ml-2">{selectedDeckOption.values}</span>
                  </div>
                  <ChevronDown size={16} className={`text-[#8888aa] transition-transform flex-shrink-0 ml-2 ${deckOpen ? 'rotate-180' : ''}`} />
                </button>

                {deckOpen && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-[#2a2a3e] border border-[#3f3f60] rounded-xl z-10 shadow-xl overflow-hidden">
                    {DECK_OPTIONS.map(opt => (
                      <button
                        key={opt.id}
                        onClick={() => { setSelectedDeck(opt.id); setDeckOpen(false) }}
                        className={`w-full px-4 py-3 text-left hover:bg-[#313150] transition-colors flex items-center justify-between cursor-pointer ${
                          selectedDeck === opt.id ? 'text-indigo-400' : 'text-white'
                        }`}
                      >
                        <span className="font-medium">{opt.label}</span>
                        <span className="text-[#555577] text-xs">{opt.values}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {selectedDeck === 'custom' && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Kartenwerte (kommagetrennt)</label>
                <input
                  type="text"
                  value={customDeck}
                  onChange={e => setCustomDeck(e.target.value)}
                  placeholder="z.B. 1, 2, 4, 8, 16, 32"
                  className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-white placeholder-[#555577] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                />
              </div>
            )}

            <button
              onClick={handleCreate}
              disabled={!createName.trim() || !roomName.trim() || createLoading}
              className="mt-auto w-full bg-indigo-500 hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-indigo-500/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {createLoading && <Loader2 size={16} className="animate-spin" />}
              {createLoading ? 'Erstelle Raum…' : 'Raum erstellen'}
            </button>
          </div>
        </div>

        {/* ── Raum joinen ── */}
        <div className="bg-[#1e1e2e] rounded-2xl border border-[#3f3f60] shadow-2xl flex flex-col">
          <div className="flex items-center gap-2 px-6 py-4 border-b border-[#3f3f60]">
            <LogIn size={16} className="text-emerald-400" />
            <span className="text-white font-semibold text-sm">Raum joinen</span>
          </div>

          <div className="p-6 flex flex-col gap-4 flex-1">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Dein Name</label>
              <input
                type="text"
                value={joinName}
                onChange={e => setJoinName(e.target.value)}
                placeholder="z.B. Anna"
                className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-white placeholder-[#555577] focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#8888aa] uppercase tracking-wide">Raum-ID</label>
              <input
                type="text"
                value={roomId}
                onChange={e => setRoomId(e.target.value.toUpperCase())}
                placeholder="z.B. AB12-CD34"
                className="w-full bg-[#2a2a3e] border border-[#3f3f60] rounded-xl px-4 py-3 text-white placeholder-[#555577] focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all font-mono tracking-widest"
              />
            </div>

            {joinError && (
              <p className="text-rose-400 text-sm bg-rose-500/10 border border-rose-500/30 rounded-xl px-4 py-2">
                {joinError}
              </p>
            )}

            <button
              onClick={handleJoin}
              disabled={!joinName.trim() || !roomId.trim() || joinLoading}
              className="mt-auto w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all shadow-lg shadow-emerald-500/20 cursor-pointer flex items-center justify-center gap-2"
            >
              {joinLoading && <Loader2 size={16} className="animate-spin" />}
              {joinLoading ? 'Trete bei…' : 'Beitreten'}
            </button>
          </div>
        </div>

      </div>

      {/* Info strip */}
      <div className="flex items-center gap-6 mt-8 text-[#555577] text-xs">
        <span className="flex items-center gap-1.5"><Users size={12} /> Kein Account nötig</span>
        <span className="flex items-center gap-1.5"><Spade size={12} /> Echtzeit-Sync</span>
      </div>
    </div>
  )
}
