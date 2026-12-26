import { useState } from "react";

const FADE_MS = 1200;

/** Giriş ekranı. Tarayıcılar sesi ancak bir tıklamadan sonra çalar; sessiz giren bu ekranı bir daha görmez. */
export default function SplashScreen({ onEnter }) {
  const [fading, setFading] = useState(false);
  const enter = (withSound) => {
    if (fading) return;
    setFading(true);
    onEnter(withSound, FADE_MS);
  };

  return (
    <div
      className={`fixed inset-0 z-[999] flex flex-col items-center justify-center gap-10 transition-opacity duration-[1200ms] ease-in-out ${fading ? "pointer-events-none opacity-0" : "opacity-100"}`}
      style={{ background: "radial-gradient(circle at center, #110e0a 0%, #000 100%)" }}
    >
      <button type="button" autoFocus onClick={() => enter(true)} className="flex cursor-pointer flex-col items-center gap-6 p-6 transition-transform duration-700 hover:scale-105">
        <span className="h-px w-32 bg-gradient-to-r from-transparent via-[#AC8A34] to-transparent opacity-60 md:w-48" />
        <span className="text-center font-serif text-xl tracking-[0.4em] text-[#E6DFC8] uppercase md:text-2xl">Giriş için tıkla</span>
        <span className="text-center text-xs tracking-[0.6em] text-[#a89558] uppercase">Av başlıyor</span>
        <span className="h-px w-32 bg-gradient-to-r from-transparent via-[#AC8A34] to-transparent opacity-60 md:w-48" />
      </button>
      <button type="button" onClick={() => enter(false)} className="cursor-pointer p-3 text-[12px] tracking-[0.15em] text-[#a09060] underline-offset-4 hover:text-[#E6DFC8] hover:underline">
        Müziksiz gir
      </button>
    </div>
  );
}
