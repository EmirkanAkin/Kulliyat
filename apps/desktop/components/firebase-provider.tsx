"use client"

import React, { createContext, useContext, useState, useEffect } from "react"
import { db, generateHunterID, generatePairingCode } from "@/lib/firebase"
import { doc, onSnapshot, setDoc, getDoc, serverTimestamp } from "firebase/firestore"
import type { Boss } from "@/lib/games"

type FirebaseContextType = {
  localUserId: string
  activeHunterId: string
  connected: boolean
  activeRole: "owner" | "editor" | "observer"
  connectToWorld: (code: string) => Promise<void>
  disconnectWorld: () => Promise<void>
  shareWorld: (role: "editor" | "observer") => Promise<string>
  syncedBosses: any[]
  ekliOyunlar: any[]
  activeGame: string | null
}

const FirebaseContext = createContext<FirebaseContextType | null>(null)

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [localUserId, setLocalUserId] = useState<string>("")
  const [activeHunterId, setActiveHunterId] = useState<string>("")
  const [connected, setConnected] = useState(false)
  const [activeRole, setActiveRole] = useState<"owner" | "editor" | "observer">("owner")
  const [syncedBosses, setSyncedBosses] = useState<any[]>([])
  const [ekliOyunlar, setEkliOyunlar] = useState<any[]>([])
  const [activeGame, setActiveGame] = useState<string | null>(null)

  useEffect(() => {
    async function initUser() {
      let storedId = localStorage.getItem("hunter_id")
      if (!storedId) {
        storedId = generateHunterID()
        localStorage.setItem("hunter_id", storedId)
      }
      setLocalUserId(storedId)

      const pairedHunterId = localStorage.getItem("paired_hunter_id")
      const pairedRole = localStorage.getItem("paired_role") as any

      if (pairedHunterId && pairedRole) {
        setActiveHunterId(pairedHunterId)
        setActiveRole(pairedRole)
        setConnected(true)
      } else {
        setActiveHunterId(storedId)
        setActiveRole("owner")
      }
    }
    initUser()
  }, [])

  // Firebase Realtime Listener
  useEffect(() => {
    if (!activeHunterId) return
    const unsubscribe = onSnapshot(doc(db, "hunters", activeHunterId), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data()
        setSyncedBosses(data.bosslar || [])
        setEkliOyunlar(data.ekliOyunlar || [])
        setActiveGame(data.activeGame || null)
      } else {
        setSyncedBosses([])
        setEkliOyunlar([])
        setActiveGame(null)
      }
    })
    return () => unsubscribe()
  }, [activeHunterId])

  async function connectToWorld(code: string) {
    const docSnap = await getDoc(doc(db, "pairing_sessions", code))
    if (docSnap.exists()) {
      const data = docSnap.data()
      const newHunterId = data.hunterId
      const newRole = data.role || "observer"
      
      setActiveHunterId(newHunterId)
      setActiveRole(newRole)
      setConnected(true)

      // Kalıcı (editor) bağlantı ise localStorage'a kaydet ki uygulama kapanıp açılınca kopmasın
      if (newRole === "editor") {
        localStorage.setItem("paired_hunter_id", newHunterId)
        localStorage.setItem("paired_role", newRole)
      } else {
        localStorage.removeItem("paired_hunter_id")
        localStorage.removeItem("paired_role")
      }
    } else {
      throw new Error("Mühür Bulunamadı")
    }
  }

  async function disconnectWorld() {
    setActiveHunterId(localUserId)
    setActiveRole("owner")
    setConnected(false)
    localStorage.removeItem("paired_hunter_id")
    localStorage.removeItem("paired_role")
  }

  async function shareWorld(role: "editor" | "observer"): Promise<string> {
    const newCode = generatePairingCode()
    await setDoc(doc(db, "pairing_sessions", newCode), {
      hunterId: localUserId,
      role,
      createdAt: serverTimestamp()
    })
    return newCode
  }

  return (
    <FirebaseContext.Provider
      value={{
        localUserId,
        activeHunterId,
        connected,
        activeRole,
        connectToWorld,
        disconnectWorld,
        shareWorld,
        syncedBosses,
        ekliOyunlar,
        activeGame,
      }}
    >
      {children}
    </FirebaseContext.Provider>
  )
}

export function useFirebase() {
  const ctx = useContext(FirebaseContext)
  if (!ctx) throw new Error("useFirebase must be used within FirebaseProvider")
  return ctx
}
