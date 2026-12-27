import { t } from "./language.js";
import { readGame } from "./ops.js";
import { cleanCode } from "./pairing.js";

/** Yayındaki sitenin adresi. */
export const SITE = "https://enhanced-boss-tracker.vercel.app";
export const STREAM_LENGTH = 16;

/** OBS'e yapıştırılan adres. Anahtar `#` sonrasındadır; tarayıcı o kısmı sunucuya göndermez. `plain`: zeminsiz görünüm. */
export const streamUrl = (key, { plain = false, site = SITE, language = "tr" } = {}) => `${site}/yayin#${key}${plain ? "&sade" : ""}${language === "en" ? "&en" : ""}`;

export function readStreamHash(hash) {
  const [key = "", ...options] = String(hash).replace(/^#/, "").split("&");
  const code = cleanCode(key, STREAM_LENGTH);
  return { key: code.length === STREAM_LENGTH ? code : null, plain: options.includes("sade"), language: options.includes("en") ? "en" : "tr" };
}

const lastAt = (boss) => boss.history.at(-1)?.at ?? 0;

/**
 * Yayında görünecek boss. Panelde ya da telefonda seçilen boss önce gelir; seçim yapılmadan (sitede) sayılan ölüm de o
 * bossu öne çıkarır. Kesilen boss, başka bir şey olana kadar kalır; ne kadar gösterileceğine sayfa karar verir.
 * `before`: bir önceki { bosses, tracked, shown }; ilk açılışta `null`.
 */
export function bossOnStream({ bosses, tracked }, before) {
  const byId = (id) => bosses.find((boss) => boss.id === id) ?? null;
  const chosen = byId(tracked);
  if (!before) return (chosen && !chosen.slain ? chosen : bosses.filter((boss) => !boss.slain && boss.deaths > 0).sort((a, b) => lastAt(b) - lastAt(a))[0])?.id ?? null;
  const old = new Map(before.bosses.map((boss) => [boss.id, boss]));
  const died = bosses.find((boss) => boss.deaths > (old.get(boss.id)?.deaths ?? 0));
  const slain = bosses.find((boss) => boss.slain && old.has(boss.id) && !old.get(boss.id).slain);
  const picked = tracked !== before.tracked ? chosen : null;
  return (slain ?? died ?? picked ?? byId(before.shown))?.id ?? null;
}

/**
 * Yayın sayfası için listeyi yalnız izler: kendi dünyasını açmaz, hiçbir şey sayamaz. Anahtar sahibince değiştirilince
 * ya da geçersizse `onGone` çağrılır. Dinlemeyi bitiren işlevi döndürür.
 */
export async function watchStream({ fs, db, uid, key, onChange, onGone }) {
  const { getDoc, setDoc, doc, collection, onSnapshot } = fs;
  const stream = await getDoc(doc(db, "streams", key));
  if (!stream.exists()) {
    if (!stream.metadata.fromCache) onGone();
    else throw new Error(t("Bağlantı yok."));
    return () => {};
  }
  const { hunterId } = stream.data();
  await setDoc(doc(db, "hunters", hunterId, "watchers", uid), { code: key });

  const parts = {};
  let open = true;
  const stops = [];
  const stop = () => {
    open = false;
    stops.forEach((end) => end());
  };
  const arrived = (patch) => {
    Object.assign(parts, patch);
    if (open && parts.bosses && parts.games) onChange({ ...parts });
  };
  const gone = (error) => {
    if (!open) return;
    if (error) console.error(error);
    stop();
    onGone();
  };
  stops.push(
    onSnapshot(doc(db, "streams", key), (snapshot) => { if (!snapshot.exists() && !snapshot.metadata.fromCache) gone(); }, gone),
    onSnapshot(doc(db, "hunters", hunterId), (snapshot) => {
      const { games = {}, tracked = null } = snapshot.data() ?? {};
      arrived({ games: Object.entries(games).map(([id, game]) => readGame(id, game)), tracked });
    }, gone),
    onSnapshot(collection(db, "hunters", hunterId, "bosses"), (snapshot) => arrived({ bosses: snapshot.docs.map(readBoss) }), gone),
  );
  return stop;
}

/** Sunucudaki boss kaydının uygulamada kullanılan hâli. */
export const readBoss = (snapshot) => {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    name: data.name,
    game: data.game,
    gameTitle: data.gameTitle ?? null,
    deaths: data.deaths ?? 0,
    slain: data.slain === true,
    slainAt: data.slainAt ?? null,
    seconds: data.seconds ?? 0,
    added: data.added === true,
    note: data.note ?? "",
    history: data.history ?? [],
    createdAt: data.createdAt ?? 0,
  };
};
