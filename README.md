# Külliyat - Real-Time Boss Tracker (Electron & Next.js)

A hardware-friendly transparent overlay architecture that runs in the background for desktop games, providing real-time data synchronization. Designed to track boss defeats, attempts, and session times natively without disrupting gameplay.

## 🚀 Tech Stack
- **Desktop Framework:** Electron.js (Transparent Frameless Overlay & IPC)
- **Frontend Framework:** Next.js (React 19)
- **State Management:** React Context API & Custom Hooks
- **Database & Sync:** Firebase Firestore (Real-time `onSnapshot` listeners)
- **Styling:** Tailwind CSS & Lucide React

## 🧠 Key Technical Achievements

* **Optimized React Renders (CPU & Memory Friendly):**  
  Addressed Electron transparent window performance bottlenecks by isolating the real-time stopwatch (`setInterval`) into an independent `<IsolatedTimer />` component. Wrapped heavy calculations (e.g., finding the longest fight out of thousands of records) in `useMemo`, and used `React.memo` with custom comparators to prevent costly re-renders of the DOM during active gameplay. This ensures zero impact on game FPS.

* **Safe IPC Architecture (No Memory Leaks):**  
  Designed a strict `WeakMap`-based Event Listener manager within `preload.js` to handle Electron's Inter-Process Communication (IPC). This robust approach prevents the wiping of global listeners upon component unmounts (`removeAllListeners` bug) and avoids dangling anonymous function references that cause severe Memory Leaks over time.

* **Real-time Sync (Co-op Tracking):**  
  Leveraged Firebase Firestore to create a "World Sharing" system via dynamic pairing codes. Users can join as "Editors" to collaboratively tick off defeated bosses in real-time (ms latency) or as "Observers" to spectate a friend's run. Achieved O(1) dictionary lookups on the client to efficiently map incoming Firebase arrays against local game databases.

## ⚙️ Local Setup

1. **Install Dependencies:**
   ```bash
   npm install
   ```

2. **Environment Variables:**
   Create a `.env.local` file in the root directory and add your Firebase configuration:
   ```env
   NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_auth_domain
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
   NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_storage_bucket
   NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_messaging_sender_id
   NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
   NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=your_measurement_id
   ```

3. **Run Application:**
   ```bash
   npm run dev
   ```
   *This concurrently spins up the Next.js frontend and the Electron application.*
