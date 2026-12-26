import { BossOverlay } from "@/components/boss-overlay"
import { FirebaseProvider } from "@/components/firebase-provider"

export default function OverlayPage() {
  return (
    <FirebaseProvider>
      <main className="relative h-screen w-screen pointer-events-none">
        <BossOverlay />
      </main>
    </FirebaseProvider>
  )
}
