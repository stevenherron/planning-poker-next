import { ArrowLeft, BarChart2, Loader2 } from 'lucide-react'
import { useRoom } from '../hooks/useRoom'

export default function HistoryScreen({ roomId, onNavigate }) {
  const { room, loading, error } = useRoom(roomId)

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 size={32} className="animate-spin text-indigo-400" />
    </div>
  )
  if (error) return (
    <div className="min-h-screen flex items-center justify-center text-rose-400">{error}</div>
  )

  const history = room?.history ?? []
  const totalSP  = history.reduce((s, h) => s + (parseInt(h.result) || 0), 0)
  const avgSP    = history.length ? (history.reduce((s, h) => s + (h.avg || 0), 0) / history.length).toFixed(1) : '–'

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center gap-4 px-6 py-4 border-b border-[#3f3f60] bg-[#1e1e2e]">
        <button
          onClick={() => onNavigate('lobby')}
          className="flex items-center gap-2 text-[#8888aa] hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft size={18} />
          Zurück
        </button>
        <div>
          <h1 className="text-white font-semibold">Story History</h1>
          <p className="text-[#8888aa] text-xs">{room?.name} · {history.length} Stories geschätzt</p>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full p-8 flex flex-col gap-6">
        {/* Summary */}
        <div className="grid grid-cols-3 gap-4">
          <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl p-5 text-center">
            <p className="text-[#8888aa] text-xs mb-1">Stories</p>
            <p className="text-3xl font-black text-white">{history.length}</p>
          </div>
          <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl p-5 text-center">
            <p className="text-[#8888aa] text-xs mb-1">Gesamt-SP</p>
            <p className="text-3xl font-black text-indigo-400">{totalSP}</p>
          </div>
          <div className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl p-5 text-center">
            <p className="text-[#8888aa] text-xs mb-1">Ø Story-Punkte</p>
            <p className="text-3xl font-black text-emerald-400">{avgSP}</p>
          </div>
        </div>

        {history.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-[#555577] text-center">
            <div>
              <BarChart2 size={48} className="mx-auto mb-4 opacity-30" />
              <p>Noch keine abgeschlossenen Stories.</p>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {[...history].reverse().map((story, index) => {
              const sortedVotes = Object.entries(story.votes ?? {}).sort((a, b) =>
                isNaN(a[0]) ? 1 : isNaN(b[0]) ? -1 : parseInt(a[0]) - parseInt(b[0])
              )
              const maxCount = sortedVotes.length ? Math.max(...sortedVotes.map(v => v[1])) : 1

              return (
                <div key={story.id} className="bg-[#1e1e2e] border border-[#3f3f60] rounded-2xl p-5 hover:border-indigo-500/30 transition-all">
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-[#2a2a3e] text-[#8888aa] text-xs flex items-center justify-center flex-shrink-0 mt-0.5">
                        {history.length - index}
                      </span>
                      <div>
                        <h3 className="text-white font-semibold">{story.title}</h3>
                        {story.completedAt && (
                          <p className="text-[#8888aa] text-xs mt-0.5">
                            {new Date(story.completedAt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-3 flex-shrink-0">
                      <div className="text-center">
                        <p className="text-[#555577] text-xs mb-1">Ergebnis</p>
                        <div className="w-12 h-16 bg-indigo-500 rounded-xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-indigo-500/20">
                          {story.result}
                        </div>
                      </div>
                      <div className="text-center">
                        <p className="text-[#555577] text-xs mb-1">Ø</p>
                        <div className="w-12 h-16 bg-[#2a2a3e] border border-[#3f3f60] rounded-xl flex items-center justify-center text-[#8888aa] font-bold text-lg">
                          {story.avg}
                        </div>
                      </div>
                    </div>
                  </div>

                  {sortedVotes.length > 0 && (
                    <div className="flex items-end gap-2 h-10">
                      {sortedVotes.map(([card, count]) => (
                        <div key={card} className="flex flex-col items-center gap-1 flex-1 max-w-[48px]">
                          <div
                            className="w-full bg-indigo-500/40 rounded-sm"
                            style={{ height: `${(count / maxCount) * 28}px`, minHeight: 4 }}
                          />
                          <span className="text-[#555577] text-xs">{card}</span>
                        </div>
                      ))}
                      <div className="flex-1" />
                      <div className="flex items-center gap-1 text-[#555577] text-xs">
                        <BarChart2 size={12} />
                        {Object.values(story.votes ?? {}).reduce((a, b) => a + b, 0)} Stimmen
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}
