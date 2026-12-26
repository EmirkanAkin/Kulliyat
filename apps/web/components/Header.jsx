import { CloseIcon, FlameIcon, LinkIcon, RuneIcon, SoundIcon } from "./icons";

const Stat = ({ label, value }) => (
  <div className="flex flex-col items-end">
    <dt className="mb-0.5 text-[10px] tracking-[0.15em] text-[#a09060] uppercase">{label}</dt>
    <dd className="text-[17px] leading-[17px] font-light text-[#E6DFC8] tabular-nums">{value}</dd>
  </div>
);

export default function Header({ stats, connected, onPair, onLeave, sound, kindled, onKindle }) {
  return (
    <header className="relative mb-6 flex w-full max-w-5xl flex-col justify-between gap-5 pb-4 md:flex-row md:items-end md:gap-0">
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#d4af37] to-transparent opacity-90" />

      <div className="flex items-center gap-3">
        <RuneIcon className="shrink-0 text-[#b8a665]" />
        <div>
          <h1 className="font-serif text-[18px] tracking-[0.15em] text-[#E6DFC8] uppercase md:tracking-[0.2em]">Düşenlerin Külliyatı</h1>
          <p className="mt-0.5 text-[10px] tracking-[0.3em] text-[#b8a665] uppercase">Boss takipçisi</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 md:justify-end md:gap-6">
        {connected ? (
          <button type="button" onClick={onLeave} className="header-button border-[#6b2c2c] bg-[#2a0e0e]/80 text-[#e07a7a] hover:border-[#8c3b3b] hover:bg-[#3d1414] hover:text-[#ff9a9a]">
            <CloseIcon size={14} /> Bağlantıyı kes
          </button>
        ) : (
          <button type="button" onClick={onPair} className="header-button border-[#4a3f2d] bg-[#1a1508]/80 text-[#b09c60] hover:border-[#8A7A4A] hover:bg-[#2a2212] hover:text-[#d8c684]">
            <LinkIcon /> Ruh çağır
          </button>
        )}

        <dl className="flex items-center gap-4 md:gap-6">
          <Stat label="Kesilen" value={stats.slain} />
          <span aria-hidden="true" className="h-8 w-px bg-[#4a3f2d]" />
          <Stat label="Toplam" value={stats.total} />
          <span aria-hidden="true" className="h-8 w-px bg-[#4a3f2d]" />
          <Stat label="Ölümler" value={stats.deaths} />
        </dl>

        <div className="group flex h-8 items-center gap-1">
          <input
            type="range" min="0" max="1" step="0.05"
            value={sound.level}
            onChange={(event) => sound.setLevel(Number(event.target.value))}
            aria-label="Ses düzeyi"
            className="custom-range w-20 md:w-0 md:opacity-0 md:transition-all md:duration-300 md:group-focus-within:w-20 md:group-focus-within:opacity-100 md:group-hover:w-20 md:group-hover:opacity-100"
            style={{ background: `linear-gradient(to right, #b8a665 ${sound.level * 100}%, #332b1f ${sound.level * 100}%)` }}
          />
          <button type="button" onClick={sound.level === 0 ? sound.start : sound.mute} aria-label={sound.level === 0 ? "Sesi aç" : "Sesi kapat"} title={sound.level === 0 ? "Sesi aç" : "Sesi kapat"} className="icon-button">
            <SoundIcon off={sound.level === 0} />
          </button>
          <button
            type="button"
            onClick={onKindle}
            aria-pressed={kindled}
            aria-label="Yüksek kontrast"
            title={kindled ? "Ateşi söndür (karanlık)" : "Ateşi harlat (yüksek kontrast)"}
            className={`icon-button ${kindled ? "text-[#ff7a45] drop-shadow-[0_0_5px_rgba(226,88,34,0.6)]" : ""}`}
          >
            <FlameIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
