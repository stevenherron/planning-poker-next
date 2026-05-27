import {
  doc, setDoc, updateDoc, onSnapshot,
  serverTimestamp, getDoc, deleteField
} from 'firebase/firestore'
import { db } from '../firebase'

// Generate a human-readable room ID like "ABCD-1234"
export function generateRoomId() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const segment = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
  return `${segment()}-${segment()}`
}

// Generate a random userId and persist it for this browser session
export function getOrCreateUserId() {
  let id = sessionStorage.getItem('pp_userId')
  if (!id) {
    id = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10)
    sessionStorage.setItem('pp_userId', id)
  }
  return id
}

// Create a new room in Firestore
export async function createRoom({ roomId, name, deck, customDeck, ownerName, ownerId }) {
  const roomRef = doc(db, 'rooms', roomId)
  await setDoc(roomRef, {
    name,
    deck,
    customDeck: customDeck || '',
    ownerName,
    phase: 'lobby',
    currentStory: '',
    createdAt: serverTimestamp(),
    lastActivity: serverTimestamp(),
    participants: {
      [ownerId]: {
        name: ownerName,
        role: 'owner',
        voted: false,
        card: null,
      }
    },
    history: [],
  })
}

// Check if a room exists
export async function roomExists(roomId) {
  const snap = await getDoc(doc(db, 'rooms', roomId))
  return snap.exists()
}

// Join an existing room as a participant
export async function joinRoom(roomId, { userId, name }) {
  const roomRef = doc(db, 'rooms', roomId)
  await updateDoc(roomRef, {
    [`participants.${userId}`]: {
      name,
      role: 'participant',
      voted: false,
      card: null,
    },
    lastActivity: serverTimestamp(),
  })
}

// Update a participant's role
export async function updateParticipantRole(roomId, userId, role) {
  await updateDoc(doc(db, 'rooms', roomId), {
    [`participants.${userId}.role`]: role,
    lastActivity: serverTimestamp(),
  })
}

// Real-time listener – calls callback with room data on every change
export function subscribeRoom(roomId, callback) {
  return onSnapshot(doc(db, 'rooms', roomId), (snap) => {
    if (snap.exists()) callback({ id: snap.id, ...snap.data() })
    else callback(null)
  })
}

// Update the room phase and optional currentStory
export async function setRoomPhase(roomId, phase, currentStory = null) {
  const update = { phase, lastActivity: serverTimestamp() }
  if (currentStory !== null) update.currentStory = currentStory
  await updateDoc(doc(db, 'rooms', roomId), update)
}

// Submit a vote
export async function submitVote(roomId, userId, card) {
  await updateDoc(doc(db, 'rooms', roomId), {
    [`participants.${userId}.voted`]: true,
    [`participants.${userId}.card`]: card,
    lastActivity: serverTimestamp(),
  })
}

// Reset all votes for a new round
export async function resetVotes(roomId) {
  const snap = await getDoc(doc(db, 'rooms', roomId))
  if (!snap.exists()) return
  const participants = snap.data().participants
  const updates = {}
  Object.keys(participants).forEach(uid => {
    updates[`participants.${uid}.voted`] = false
    updates[`participants.${uid}.card`] = null
  })
  await updateDoc(doc(db, 'rooms', roomId), {
    ...updates,
    phase: 'voting',
    discussion: null,
    lastActivity: serverTimestamp(),
  })
}

// Set discussion highlights (visible to all clients)
export async function setDiscussion(roomId, lowUserId, highUserId) {
  await updateDoc(doc(db, 'rooms', roomId), {
    discussion: { low: lowUserId, high: highUserId },
    lastActivity: serverTimestamp(),
  })
}

// Clear discussion highlights
export async function clearDiscussion(roomId) {
  await updateDoc(doc(db, 'rooms', roomId), {
    discussion: null,
  })
}

// Leave a room (self) or remove a participant (by moderator/owner)
export async function removeParticipant(roomId, targetUserId) {
  await updateDoc(doc(db, 'rooms', roomId), {
    [`participants.${targetUserId}`]: deleteField(),
    lastActivity: serverTimestamp(),
  })
}

// Save completed story to history and go back to lobby
export async function completeStory(roomId, story) {
  const snap = await getDoc(doc(db, 'rooms', roomId))
  if (!snap.exists()) return
  const { history = [], participants } = snap.data()

  // Build vote distribution
  const votes = {}
  Object.values(participants).forEach(p => {
    if (p.card && p.role !== 'spectator') {
      votes[p.card] = (votes[p.card] || 0) + 1
    }
  })
  const numericVotes = Object.values(participants)
    .filter(p => p.card && !isNaN(p.card))
    .map(p => parseFloat(p.card))
  const avg = numericVotes.length
    ? parseFloat((numericVotes.reduce((a, b) => a + b, 0) / numericVotes.length).toFixed(1))
    : 0

  const newEntry = {
    id: Date.now().toString(),
    title: story.title,
    result: story.result,
    avg,
    votes,
    completedAt: new Date().toISOString(),
  }

  // Reset votes and go to lobby
  const resetUpdates = {}
  Object.keys(participants).forEach(uid => {
    resetUpdates[`participants.${uid}.voted`] = false
    resetUpdates[`participants.${uid}.card`] = null
  })

  await updateDoc(doc(db, 'rooms', roomId), {
    ...resetUpdates,
    history: [...history, newEntry],
    phase: 'lobby',
    currentStory: '',
    discussion: null,
    lastActivity: serverTimestamp(),
  })
}
