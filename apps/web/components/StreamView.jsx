"use client";

import { useEffect, useState } from "react";
import { GAMES, bossOnStream, buildLibrary, ownGames, readStreamHash, setLanguage, watchStream } from "@kulliyat/core";
import { StreamCard, paletteStyle, useT } from "@kulliyat/ui";
import { db, fs, signIn } from "../lib/firebase";

const RETRY_MS = 5000;
/** Sunucu uzun süre yanıt vermezse (günlük kota gibi) denemeler bu kadar seyrekleşir. */
const RETRY_LIMIT_MS = 60_000;
/** Kesilen boss bu kadar ekranda kalır, sonra oyunun toplamı görünür. */
const SLAIN_MS = 12_000;

const Message = ({ children }) => (
  <p style={{ ...paletteStyle(GAMES[0]), fontSize: "3.125vw" }} className="p-[0.4em]"><span className="block rounded-[1em] border border-line bg-ground/92 px-[1.3em] py-[1em] text-ink">{children}</span></p>
);

export default function StreamView() {
  const t = useT();
  const [view, setView] = useState(null); // { world, shown }
  const [gone, setGone] = useState(false);
  const [plain, setPlain] = useState(false);
  const [finished, setFinished] = useState(null);

  useEffect(() => {
    let [stop, closed, retry, wait] = [null, false, null, RETRY_MS];
    // Yayında hata yazısı görünmesin: ekrandaki son sayı kalır, sessizce yeniden denenir.
    const again = () => {
      if (closed) return;
      retry = setTimeout(open, wait);
      wait = Math.min(wait * 2, RETRY_LIMIT_MS);
    };
    const open = async () => {
      const { key, plain: wanted, language } = readStreamHash(location.hash);
      setLanguage(language);
      setPlain(wanted);
      if (!key) return setGone(true);
      try {
        const end = await watchStream({
          fs, db, key, uid: await signIn(),
          onChange: (world) => {
            wait = RETRY_MS;
            setView((before) => ({ world, shown: bossOnStream(world, before && { ...before.world, shown: before.shown }) }));
          },
          onGone: () => setGone(true),
          onLost: again,
        });
        if (closed) end();
        else stop = end;
      } catch (error) {
        console.error(error);
        again();
      }
    };
    const reload = () => location.reload();
    addEventListener("hashchange", reload);
    open();
    return () => {
      closed = true;
      clearTimeout(retry);
      removeEventListener("hashchange", reload);
      stop?.();
    };
  }, []);

  const boss = view?.world.bosses.find((item) => item.id === view.shown) ?? null;
  const ended = boss?.slain ? `${boss.id}-${boss.slainAt}` : null;
  useEffect(() => {
    if (!ended) return undefined;
    const timer = setTimeout(() => setFinished(ended), SLAIN_MS);
    return () => clearTimeout(timer);
  }, [ended]);

  if (gone) return <Message>{t("Bu yayın adresi geçerli değil. Külliyat'tan yeniden kopyala.")}</Message>;
  if (!view) return null;
  const library = buildLibrary(view.world.games, view.world.bosses);
  const game = library.find((item) => item.id === (boss?.game ?? ownGames(view.world)[0]));
  if (!game) return <Message>{t("Yayın ekranı bağlandı. Külliyat'ta bir oyun ekle.")}</Message>;
  return <StreamCard game={game} boss={ended && finished === ended ? null : boss} plain={plain} />;
}
