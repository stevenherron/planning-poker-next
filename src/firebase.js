import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'

const firebaseConfig = {
  apiKey: "AIzaSyBz6u7gsTToWlKOTVajDb4a1gwgbO0_h1Q",
  authDomain: "planning-poker-next.firebaseapp.com",
  projectId: "planning-poker-next",
  storageBucket: "planning-poker-next.firebasestorage.app",
  messagingSenderId: "1006058631428",
  appId: "1:1006058631428:web:601f8c08de58efb804e051"
}

const app = initializeApp(firebaseConfig)
export const db = getFirestore(app)
