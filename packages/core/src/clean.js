// Sunucudan, telefondaki kayıttan ya da yedekten gelen veri burada süzülür. Güvenlik kuralları liste ve sözlüklerin içine
// tek tek bakamaz; beklenmeyen bir tür (yazı yerine nesne, takvime sığmayan tarih) ekranı çökertmesin.
import { OTHER_GAME } from "./games.js";

const KINDS = ["died", "slain", "restored"];
/** Takvimin tanıdığı en uzak an; ötesindeki sayı tarihe çevrilirken hata verir. */
const LAST_MOMENT = 8.64e15;

const isText = (value) => typeof value === "string";
export const isMoment = (value) => Number.isFinite(value) && Math.abs(value) <= LAST_MOMENT;
export const moment = (value, fallback = null) => (isMoment(value) ? value : fallback);
export const whole = (value, limit = Number.MAX_SAFE_INTEGER) => (Number.isFinite(value) ? Math.min(limit, Math.max(0, Math.floor(value))) : 0);
const color = (value) => (isText(value) && /^#[0-9a-f]{6}$/i.test(value) ? value : null);
const image = (value) => (isText(value) && /^https:\/\/\S+$/.test(value) ? value.slice(0, 500) : null);

/** Oyunun kaydedilecek ve gösterilecek görünümü; tanınmayan değerler boş bırakılır. */
export const cleanLook = (look) => ({ cover: image(look?.cover), hero: image(look?.hero), accent: color(look?.accent), ground: color(look?.ground) });

const isEvent = (event) => KINDS.includes(event?.kind) && (event.at == null || isMoment(event.at)) && (event.label == null || isText(event.label));

/** Geçerli olaylar olduğu gibi kalır: geri alınan ölüm sunucudan birebir aynı kayıtla silinir. */
export const cleanHistory = (history) => (Array.isArray(history) ? history.filter(isEvent) : []);

/** Kayıtlı bossun uygulamada kullanılan hâli. */
export const cleanBoss = (id, data) => ({
  id,
  name: isText(data?.name) && data.name ? data.name : id,
  game: isText(data?.game) && data.game ? data.game : OTHER_GAME,
  gameTitle: isText(data?.gameTitle) ? data.gameTitle : null,
  deaths: whole(data?.deaths),
  slain: data?.slain === true,
  slainAt: moment(data?.slainAt),
  seconds: whole(data?.seconds),
  added: data?.added === true,
  note: isText(data?.note) ? data.note : "",
  history: cleanHistory(data?.history),
  createdAt: moment(data?.createdAt, 0),
});
