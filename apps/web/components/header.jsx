import Link from "next/link";
import { useT } from "@kulliyat/ui";
import { useHomePage } from "@/lib/language";
import { ListIcon, SettingsIcon, SoundIcon, StatsIcon, UsersIcon } from "@/components/icons";

const VIEWS = [
  { id: "bosses", label: "Bosslar", Icon: ListIcon },
  { id: "stats", label: "İstatistikler", Icon: StatsIcon, short: "İstatistik" },
  { id: "coop", label: "Birlikte oyna", Icon: UsersIcon, short: "Birlikte" },
  { id: "settings", label: "Ayarlar", Icon: SettingsIcon },
];

/** `note`: yoldaşın listesindeyken kısa not. */
export default function Header({ view, onView, note, sound }) {
  const t = useT();
  const home = useHomePage();
  const off = sound.level === 0;
  return (
    <header className="relative z-10 md:border-b md:border-edge md:bg-panel md:shadow-[0_6px_20px_rgb(0_0_0/0.45)]">
      <div className="mx-auto flex max-w-[1288px] items-center gap-3 px-[18px] pt-2.5 pb-1 md:h-[73px] md:px-6 md:py-0">
        <Link href={home} title={t("Tanıtım sayfası")} className="title text-[28px] font-bold max-md:mr-auto md:mr-3 md:text-[32px]">{t("Külliyat")}</Link>
        <nav aria-label={t("Ana menü")} className="mr-auto hidden h-11 items-center rounded-xl border border-edge bg-raised px-1 md:flex">
          {VIEWS.map(({ id, label }) => (
            <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)} className={`h-9 rounded-lg px-3.5 font-medium transition-colors ${view === id ? "bg-ink text-ground" : "text-ink hover:bg-ground/40"}`}>
              {t(label)}
            </button>
          ))}
        </nav>
        {note && <span role="status" className="text-[15px] text-muted">{note}</span>}
        <button type="button" onClick={sound.toggle} aria-pressed={!off} aria-label={t("Ses")} title={off ? t("Sesi aç") : t("Sesi kapat")} className={`icon-raised size-11 ${off ? "" : "text-accent"}`}>
          <SoundIcon off={off} />
        </button>
      </div>
    </header>
  );
}

/** Telefonda menü ekranın altındadır. */
export function BottomBar({ view, onView }) {
  const t = useT();
  return (
    <nav aria-label={t("Ana menü")} className="fixed inset-x-0 bottom-0 z-20 flex border-t border-edge bg-panel pb-[env(safe-area-inset-bottom)] md:hidden">
      {VIEWS.map(({ id, label, short = label, Icon }) => (
        <button key={id} type="button" aria-current={view === id ? "page" : undefined} onClick={() => onView(id)} className={`flex h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${view === id ? "font-semibold text-ink" : "font-medium text-muted"}`}>
          <span className={`grid h-[26px] w-[46px] place-items-center rounded-full ${view === id ? "bg-accent text-on-accent" : ""}`}><Icon size={18} /></span>
          {t(short)}
        </button>
      ))}
    </nav>
  );
}
