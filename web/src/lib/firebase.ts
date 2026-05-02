import { initializeApp } from 'firebase/app'
import {
  GoogleAuthProvider,
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth'
import { env } from '../config/env'

const firebaseApp = initializeApp(env.firebase)
export const auth = getAuth(firebaseApp)
export const googleProvider = new GoogleAuthProvider()

setPersistence(auth, browserLocalPersistence).catch((error) => {
  console.error('Failed to configure Firebase persistence', error)
})
