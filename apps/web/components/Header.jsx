import Link from "next/link";
import { useT } from "@kulliyat/ui";
import { useHomePage } from "../lib/language";
import { FlameIcon, SoundIcon } from "./icons";

const VIEWS = [["bosses", "Bosslar"], ["stats", "İstatistikler"]];

function Sound({ sound }) {
  const t = useT();
  const off = sound.level === 0;
  return (
    <div className="group flex items-center rounded-xl border border-edge bg-raised hover:border-ink">
      <input
        type="range" min="0" max="1" step="0.05" value={sound.level} aria-label={t("Ses düzeyi")}
        onChange={(event) => sound.setLevel(Number(event.target.value))}
        className="hidden h-11 w-0 cursor-pointer accent-(--accent) opacity-0 transition-all group-focus-within:ml-3 group-focus-within:w-20 group-focus-within:opacity-100 group-hover:ml-3 group-hover:w-20 group-hover:opacity-100 md:block"
      />
      <button type="button" onClick={sound.toggle} aria-pressed={!off} aria-label={t("Kamp ateşi sesi")} title={off ? t("Sesi aç") : t("Sesi kapat")} className={`grid size-[42px] shrink-0 place-items-center ${off ? "" : "text-accent"}`}>
        <SoundIcon off={off} />
      </button>
    </div>
  );
}

/** `view` boşsa listede henüz oyun yoktur; menü görünmez. */
export default function Header({ view, onView, connected, role, onPair, onLeave, sound, kindled, onKindle }) {
  const t = useT();
  const home = useHomePage();
  return (
    <header className={`relative z-10 ${view ? "border-b border-edge bg-panel shadow-[0_6px_20px_rgb(0_0_0/0.45)]" : ""}`}>
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-x-2.5 gap-y-2.5 px-5 py-3.5 md:px-6">
        <Link href={home} title={t("Tanıtım sayfası")} className="title mr-auto text-[30px] font-bold md:mr-3.5">{t("Külliyat")}</Link>
        {view && (
          <nav aria-label={t("Ana menü")} className="order-last flex h-11 w-full items-center rounded-xl border border-edge bg-raised px-1 md:order-none md:mr-auto md:w-auto">
            {VIEWS.map(([id, label]) => (
              <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)} className={`h-9 flex-1 rounded-lg px-3.5 font-medium transition-colors md:flex-none ${view === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>
                {t(label)}
              </button>
            ))}
          </nav>
        )}
        {!view && <span className="hidden flex-1 md:block" />}
        <Sound sound={sound} />
        <button type="button" onClick={onKindle} aria-pressed={kindled} aria-label={t("Ateşi harlat, ekranı aydınlat")} title={kindled ? t("Ateşi söndür") : t("Ateşi harlat")} className={`icon-raised size-11 ${kindled ? "text-accent" : ""}`}>
          <FlameIcon />
        </button>
        {connected && role && <span role="status" className="hidden px-1.5 text-[15px] text-muted md:block">{role === "observer" ? t("Canlı izliyorsun") : t("Birlikte sayıyorsunuz")}</span>}
        {connected ? (
          <button type="button" onClick={onLeave} className="button-raised min-h-11 px-4">{t("Bağlantıyı kes")}</button>
        ) : (
          <button type="button" onClick={onPair} className="button-ink min-h-11 px-4.5">{t("Kodla bağlan")}</button>
        )}
      </div>
    </header>
  );
}
