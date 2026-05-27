import { useState, useEffect } from 'react'
import HomeScreen from './screens/HomeScreen'
import LobbyScreen from './screens/LobbyScreen'
import VotingScreen from './screens/VotingScreen'
import ResultsScreen from './screens/ResultsScreen'
import HistoryScreen from './screens/HistoryScreen'
import { subscribeRoom, getOrCreateUserId } from './lib/rooms'

export default function App() {
  const [screen, setScreen] = useState('home')
  const [activeRoomId, setActiveRoomId] = useState(null)
  const [showHistory, setShowHistory] = useState(false)

  // Central phase watcher – all clients follow Firestore phase automatically
  // Also detects when the current user has been removed from the room
  useEffect(() => {
    if (!activeRoomId) return
    const userId = getOrCreateUserId()
    const unsub = subscribeRoom(activeRoomId, (room) => {
      if (!room) return
      // If current user is no longer in participants → they were removed
      if (room.participants && !(userId in room.participants)) {
        setActiveRoomId(null)
        setScreen('home')
        setShowHistory(false)
        return
      }
      if (room.phase === 'lobby')   setScreen('lobby')
      if (room.phase === 'voting')  setScreen('voting')
      if (room.phase === 'results') setScreen('results')
    })
    return () => unsub()
  }, [activeRoomId])

  const navigate = (to, data = {}) => {
    if (data.roomId) {
      setActiveRoomId(data.roomId)
      setScreen(to)
    } else if (to === 'history') {
      setShowHistory(true)
    } else if (to === 'lobby' && showHistory) {
      setShowHistory(false)
    } else {
      setScreen(to)
    }
  }

  if (showHistory) {
    return <HistoryScreen roomId={activeRoomId} onNavigate={navigate} />
  }

  return (
    <div className="min-h-screen bg-[#13131f]">
      {screen === 'home'    && <HomeScreen onNavigate={navigate} />}
      {screen === 'lobby'   && <LobbyScreen roomId={activeRoomId} onNavigate={navigate} />}
      {screen === 'voting'  && <VotingScreen roomId={activeRoomId} onNavigate={navigate} />}
      {screen === 'results' && <ResultsScreen roomId={activeRoomId} onNavigate={navigate} />}
    </div>
  )
}
