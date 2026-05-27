import { useEffect, useState } from 'react'
import { subscribeRoom, getOrCreateUserId } from '../lib/rooms'

export function useRoom(roomId) {
  const [room, setRoom] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!roomId) return
    const unsub = subscribeRoom(roomId, (data) => {
      if (data === null) setError('Raum nicht gefunden')
      else setRoom(data)
      setLoading(false)
    })
    return () => unsub()
  }, [roomId])

  const userId = getOrCreateUserId()
  const me = room?.participants?.[userId] ?? null
  const participantsList = room
    ? Object.entries(room.participants ?? {}).map(([id, p]) => ({ id, ...p }))
    : []

  return { room, loading, error, userId, me, participantsList }
}
