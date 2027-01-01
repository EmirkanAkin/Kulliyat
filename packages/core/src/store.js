import { NOTE_LIMIT, makeBackup } from "./backup.js";
import { bossId, resolveBoss } from "./catalog.js";
import { cleanBoss, cleanLook, isMoment, moment } from "./clean.js";
import { gameId, isKnownGame } from "./games.js";
import { t } from "./language.js";
import { convertLegacy } from "./legacy.js";
import { applyWorldOp, diedEvent, endingRun, freshBoss, isTraceable, keepsPlace, readGame } from "./ops.js";
import { CODE_MINUTES, RECOVERY_LENGTH, cleanCode, createCode, isCompleteCode, normalizeRole } from "./pairing.js";
import { ROAD, roadId } from "./road.js";
import { ownGames } from "./stats.js";
import { STREAM_LENGTH, readBoss } from "./stream.js";

/** Biten turun kaydı `past` altında, bossun kimliği ve turun bittiği anla durur; iki turun kaydı üst üste gelmez. */
const pastKey = ({ id, endedAt }) => `${id}~${endedAt}`;
const readPast = (snapshot) => ({ ...readBoss(snapshot), id: snapshot.id.slice(0, snapshot.id.lastIndexOf("~")), endedAt: snapshot.data().endedAt });

/** Telefonda saklanan liste, sunucudan gelen gibi süzülür: eski bir sürümün yazdığı bozuk kayıt açılışta çökmesin. */
const readCache = ({ bosses, past, games }) => ({
  bosses: (bosses ?? []).map((boss) => cleanBoss(boss.id, boss)),
  past: (past ?? []).filter((boss) => isMoment(boss.endedAt)).map((boss) => ({ ...cleanBoss(boss.id, boss), endedAt: boss.endedAt })),
  games: (games ?? []).map((game) => readGame(game.id, game)),
});

const KEYS = { own: "hunter_id", world: "paired_hunter_id", role: "paired_role", cache: "world_cache", outbox: "outbox", invites: "invites", saved: "recovery_saved", past: "past_worlds", later: "recovery_later" };
const RETRY_MS = 5000;
/** Uzun kesintide denemeler en çok bu kadar seyrekleşir. */
const RETRY_LIMIT_MS = 30_000;
const HISTORY_LIMIT = 2000;
const CACHE_MS = 400;
const SLOW_MS = 8000;
/** Bağlantı izlenirken kaç milisaniyede bir bakılır; bu kadar bekleyen yazma gecikmiş, bunun üstündeki takılmış sayılır. */
const PULSE_MS = 3000;
const STUCK_MS = 10_000;
/** Bir listedeki en çok boss kaydı; hazır listelerin tamamı bunun yarısından azdır. */
export const BOSS_LIMIT = 3000;
/** Paylaşma ekranı açıkken kodun süresi bu sıklıkla denetlenir ve bitmesine bu kadar kala yenisi alınır. */
const INVITE_CHECK_MS = 5000;
const INVITE_EARLY_MS = 60_000;
/** Elle yazılabilecek en büyük ölüm sayısı. */
export const DEATH_LIMIT = 99_999;
const REMIND_MS = 7 * 86_400_000;
/** Bir seferde yazılan geçmiş kaydı; istek boyutu sınırına dayanmasın. */
const BATCH_EVENTS = 20_000;

const SECRETS = { recovery: { folder: "recovery", name: "recovery" }, stream: { folder: "streams", name: "stream" } };

const EMPTY_WORLD = { bosses: [], past: [], games: [], activeGame: null, tracked: null, members: [] };
const FIRST_STATE = { status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", offline: false, remindRecovery: false, invite: null, ...EMPTY_WORLD };

export class TrackerError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const isDenied = (error) => error?.code === "permission-denied";

/**
 * Üç uygulamanın ortak veri katmanı. Firebase işlevlerini, oturum açmayı ve yerel depoyu dışarıdan alır;
 * bu yüzden web, Electron ve React Native'de aynı kod çalışır.
 *
 * Her boss ayrı belgedir ve ölümler `increment` ile yazılır: iki cihaz aynı anda yazınca kayıt kaybolmaz.
 *
 * Web ve Electron'da Firestore kayıtları kendisi diske yazar. React Native'de yazamaz; orada `offline: true`
 * verilir: son liste ve henüz gönderilmemiş işlemler `storage` içinde tutulur, bağlantı gelince gönderilir.
 *
 * React Native bağlantının geldiğini de haber vermez; Firestore ölü bağlantıyı bekler durur. `network` verilirse
 * ({ reachable, reset }) gönderilmemiş işlem varken bağlantıyı depo izler ve gelince Firestore'u yeniden bağlar.
 */
export class TrackerStore {
  #fs; #db; #signIn; #signOut; #storage; #device; #random; #now; #eraser;
  #state = FIRST_STATE;
  #listeners = new Set();
  #noticeListeners = new Set();
  #unsubscribe = [];
  #retry = null;
  /** Art arda kaç bağlantı denemesi boşa çıktı. */
  #failures = 0;
  #run = 0;
  #lastEvent = 0;
  #offline;
  /** Sunucudaki liste geldi mi? Gelene kadar telefondaki liste gösterilir ve işlemler sırada bekler. */
  #live = false;
  #outbox = [];
  /** Firestore'dan gelen son liste ve yanıtı beklenen işlemler. Yazılan değişiklik listeye biraz sonra yansır; o arada
   *  gelen eski liste ekrandaki sayıyı geri götürmesin diye bekleyen işlemler her gelenin üzerine yeniden uygulanır. */
  #base = EMPTY_WORLD;
  #recent = [];
  #opened = null;
  #saving = Promise.resolve();
  #cacheTimer = null;
  #slow = null;
  #network;
  #pulse = null;
  /** Gönderilen ve yanıtı beklenen işlemlerin gönderildiği an. */
  #sending = new Map();
  /** Yeniden bağlanırken listeler bir an "bağlantısız" görünür; ekrana yansımasın. */
  #resetting = false;
  #resetAt = -Infinity;
  /** Açık paylaşma ekranı: rolü, verdiği kodlar ve son kodun bittiği an. */
  #sharing = null;

  constructor({ fs, db, signIn, signOut, storage, device, random, offline = false, network = null, eraser = null, now = Date.now }) {
    this.#offline = offline;
    this.#network = network;
    this.#fs = fs;
    this.#db = db;
    this.#signIn = signIn;
    this.#signOut = signOut;
    this.#storage = storage;
    this.#device = device;
    this.#random = random;
    this.#now = now;
    this.#eraser = eraser;
  }

  // — Okuma —

  getState = () => this.#state;

  subscribe = (listener) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Kullanıcıya gösterilecek olaylar: { type: "error" | "info", message } */
  onNotice = (listener) => {
    this.#noticeListeners.add(listener);
    return () => this.#noticeListeners.delete(listener);
  };

  get canEdit() {
    return this.#state.status === "ready" && this.#state.role !== "observer";
  }

  get isOwnWorld() {
    return this.#state.worldId === this.#state.ownId;
  }

  // — Yaşam döngüsü —

  /** Oturumu açar, kendi dünyanı hazırlar (gerekirse eski kaydı taşır) ve son açık dünyayı dinler. */
  start = async () => {
    const run = ++this.#run;
    this.#stopListening();
    clearTimeout(this.#retry);
    if (this.#offline) await (this.#opened ??= this.#openCache());
    if (run !== this.#run) return;
    if (!this.#hasCache) this.#set({ status: "loading", error: null });
    try {
      const uid = await this.#signIn();
      if (this.#hasCache && uid !== this.#state.uid) this.#set({ ...EMPTY_WORLD, worldId: null, status: "loading" });
      const ownId = await this.#openOwnWorld(uid);
      if (run !== this.#run) return;
      this.#set({ uid, ownId });
      await this.syncWorld();
      this.#sweepInvites().catch(console.error);
      this.#checkRecovery(ownId).catch(console.error);
    } catch (error) {
      if (run !== this.#run) return;
      console.error(error);
      this.#lost(t("Bağlantı kurulamadı. Yeniden deneniyor…"));
    }
  };

  /** Bağlantı yok: telefonda liste varsa onunla devam edilir, yoksa hata gösterilir. */
  #lost(message) {
    this.#set(this.#hasCache ? { offline: true } : { status: "error", error: message });
    // Süre her denemede ikiye katlanır; küçük rastgele pay, bütün cihazların aynı anda sormasını önler.
    const wait = Math.min(RETRY_LIMIT_MS, RETRY_MS * 2 ** this.#failures++);
    this.#retry = setTimeout(this.start, wait * (0.8 + Math.random() * 0.2));
  }

  stop = () => {
    this.#run++;
    clearTimeout(this.#retry);
    clearTimeout(this.#pulse);
    this.#pulse = null;
    this.closeInvite();
    this.#stopListening();
  };

  /** Açık dünyayı yerel depodan okur. Masaüstünde iki pencere aynı dünyayı böyle izler. */
  syncWorld = async () => {
    if (!this.#state.ownId) return;
    const [world, role] = await Promise.all([this.#storage.get(KEYS.world), this.#storage.get(KEYS.role)]);
    if (world && world !== this.#state.ownId) this.#listen(world, normalizeRole(role));
    else this.#listen(this.#state.ownId, "owner");
  };

  async #openOwnWorld(uid) {
    const { getDoc, setDoc } = this.#fs;
    const stored = await this.#storage.get(KEYS.own);
    if (stored && stored !== uid) {
      const old = await getDoc(this.#hunter(stored)).catch((error) => {
        // Belge başka bir oturuma aitse (tarayıcı verisi yarım silinmişse) yeni dünya açılır.
        if (isDenied(error)) return null;
        throw error;
      });
      if (old?.exists()) {
        await this.#claim(old, uid);
        return stored;
      }
    }
    let id = uid;
    const mine = await getDoc(this.#hunter(uid)).catch((error) => {
      if (isDenied(error)) return null;
      throw error;
    });
    if (!mine) {
      // Bu dünya kurtarma koduyla başka bir cihaza taşınmış; bu cihaz yeni ve boş bir dünyayla sürer.
      id = `${uid}-${this.#now()}`;
      this.#notify("info", t("Kayıtların kurtarma koduyla başka bir cihaza taşınmış. Bu cihazda yeni bir liste açıldı."));
    }
    if (!mine?.exists()) {
      await setDoc(this.#hunter(id), { owner: uid, version: 2, games: {}, activeGame: null, tracked: null, createdAt: this.#now() });
    }
    await this.#storage.set(KEYS.own, id);
    return id;
  }

  /**
   * Eski sürümün belgesini sahiplenir ve dizideki bossları ayrı belgelere taşır. Yarıda kesilirse
   * bir sonraki açılışta baştan yapılır. Eski dizi silinmez, yedek olarak durur.
   */
  async #claim(snapshot, uid) {
    const { updateDoc, writeBatch, doc } = this.#fs;
    const data = snapshot.data();
    if (data.owner && data.version === 2) return;
    if (!data.owner) await updateDoc(snapshot.ref, { owner: uid });

    const legacy = convertLegacy(data, this.#now());
    for (let start = 0; start < legacy.bosses.length; start += 400) {
      const batch = writeBatch(this.#db);
      for (const { id, ...boss } of legacy.bosses.slice(start, start + 400)) {
        batch.set(doc(this.#db, "hunters", snapshot.id, "bosses", id), boss);
      }
      await batch.commit();
    }
    await updateDoc(snapshot.ref, {
      version: 2, games: legacy.games, activeGame: legacy.activeGame, tracked: legacy.tracked, createdAt: this.#now(),
    });
  }

  #listen(worldId, role) {
    if (this.#unsubscribe.length && worldId === this.#state.worldId && role === this.#state.role) return;
    this.#stopListening();
    const { onSnapshot, collection, doc } = this.#fs;
    const own = worldId === this.#state.ownId;
    if (this.#hasCache && worldId === this.#state.worldId) {
      this.#set({ role });
      this.#slow = setTimeout(() => this.#set({ offline: true }), SLOW_MS);
    } else this.#set({ ...EMPTY_WORLD, worldId, role, status: "loading", error: null, offline: false });

    const waiting = new Set(["hunter", "bosses", "past"]);
    const first = {};
    const arrived = (name, patch, metadata) => {
      if (this.#live) {
        this.#base = { ...this.#base, ...patch };
        return this.#set({ ...this.#withRecent(), offline: this.#resetting ? this.#state.offline : this.#offline && metadata?.fromCache === true });
      }
      // Telefonda Firestore'un kendi kaydı yoktur: bağlantı yokken gelen boş yanıt listeyi silmesin.
      if (this.#offline && metadata?.fromCache) return;
      waiting.delete(name);
      Object.assign(first, patch);
      if (!waiting.size) this.#goLive(first);
    };
    const options = { includeMetadataChanges: this.#offline };
    const failed = (error) => {
      if (this.#state.worldId !== worldId) return;
      console.error(error);
      if (!own && isDenied(error)) {
        this.#leave(t("Bu listeyle bağlantın kesildi. Sahibinden yeni bir kod iste."));
      } else {
        this.#stopListening();
        this.#lost(t("Veriler alınamadı. Yeniden deneniyor…"));
      }
    };

    this.#unsubscribe = [
      onSnapshot(this.#hunter(worldId), options, (snapshot) => {
        const data = snapshot.data() ?? {};
        arrived("hunter", {
          games: Object.entries(data.games ?? {})
            .map(([id, game]) => readGame(id, game))
            .sort((a, b) => a.addedAt - b.addedAt),
          activeGame: data.activeGame ?? null,
          tracked: data.tracked ?? null,
        }, snapshot.metadata);
      }, failed),
      onSnapshot(collection(this.#db, "hunters", worldId, "bosses"), options, (snapshot) => {
        arrived("bosses", {
          bosses: snapshot.docs.map(readBoss).sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name)),
        }, snapshot.metadata);
      }, failed),
      onSnapshot(collection(this.#db, "hunters", worldId, "past"), options, (snapshot) => {
        arrived("past", { past: snapshot.docs.map(readPast).filter((boss) => isMoment(boss.endedAt)) }, snapshot.metadata);
      }, (error) => {
        // Kurallar uygulamadan sonra gönderilmişse eski turlar okunamaz; liste yine açılır.
        if (this.#state.worldId === worldId && isDenied(error)) arrived("past", { past: [] });
        else failed(error);
      }),
    ];
    if (own) {
      this.#unsubscribe.push(onSnapshot(collection(this.#db, "hunters", worldId, "members"), (snapshot) => {
        this.#set({ members: snapshot.docs.map((item) => ({ ...item.data(), uid: item.id, joinedAt: moment(item.data().joinedAt, 0) })).sort((a, b) => a.joinedAt - b.joinedAt) });
      }, failed));
    } else {
      // Sahip bağlantıyı kaldırırsa ya da rolü değişirse bu cihaz hemen öğrenir.
      this.#unsubscribe.push(onSnapshot(doc(this.#db, "hunters", worldId, "members", this.#state.uid), (snapshot) => {
        if (!snapshot.exists()) {
          if (!snapshot.metadata?.fromCache) this.#leave(t("Bu listeyle bağlantın kesildi. Sahibinden yeni bir kod iste."));
        } else if (normalizeRole(snapshot.data().role) !== this.#state.role) {
          this.#set({ role: normalizeRole(snapshot.data().role) });
        }
      }, failed));
    }
  }

  #stopListening() {
    for (const unsubscribe of this.#unsubscribe) unsubscribe();
    this.#unsubscribe = [];
    this.#live = false;
    this.#recent = [];
    clearTimeout(this.#slow);
  }

  // — Bağlantısız çalışma —

  get #hasCache() {
    return this.#offline && this.#state.worldId !== null && this.#state.status === "ready";
  }

  /**
   * Bağlantı yokken ya da yazma beklerken sunucuya ulaşılıyor mu diye bakar. Yeniden ulaşılınca (ya da yazma uzun süre
   * takılı kalınca) Firestore'u baştan bağlar; bekleyen yazmalar o anda gider. İş bitince kendiliğinden durur.
   */
  #watchNetwork(down = false) {
    if (!this.#network || this.#pulse) return;
    const pulse = setTimeout(async () => {
      const waited = this.#now() - Math.min(...this.#sending.values());
      const mayReset = this.#now() - this.#resetAt >= STUCK_MS;
      if (this.#state.offline || waited >= PULSE_MS - 500) {
        const up = await this.#network.reachable().catch(() => false);
        if (this.#pulse !== pulse) return; // depo bu arada durdu
        if (!up) {
          down = true;
          this.#set({ offline: true });
        } else if (down || (mayReset && (this.#state.offline || waited >= STUCK_MS))) {
          this.#resetting = true;
          await this.#network.reset().catch(console.error);
          this.#resetting = false;
          if (this.#pulse !== pulse) return;
          this.#resetAt = this.#now();
          down = false;
        }
      }
      this.#pulse = null;
      if (this.#sending.size || this.#state.offline) this.#watchNetwork(down);
    }, PULSE_MS);
    this.#pulse = pulse;
  }

  /** Son açılıştaki liste ve gönderilmemiş işlemler: uygulama internet olmadan da dolu açılır. */
  async #openCache() {
    try {
      const [cache, outbox] = await Promise.all([this.#storage.get(KEYS.cache), this.#storage.get(KEYS.outbox)]);
      this.#outbox = JSON.parse(outbox ?? "[]");
      const saved = JSON.parse(cache ?? "null");
      if (!saved?.worldId) return;
      this.#set({ ...this.#withQueued({ ...EMPTY_WORLD, ...saved, ...readCache(saved) }, saved.worldId), status: "ready", error: null });
    } catch (error) {
      console.error(error); // Bozuk kayıt açılışı engellemez; liste sunucudan gelir.
    }
  }

  #queued = (worldId) => this.#outbox.filter((op) => op.world === worldId);

  #withQueued = (world, worldId) =>
    this.#queued(worldId).reduce((step, op) => (op.sent && !isTraceable(op) ? step : applyWorldOp(step, op)), world);

  /** Sunucudaki liste geldi: bekleyen işlemler üzerine uygulanır ve gönderilir. */
  #goLive(world) {
    this.#live = true;
    this.#failures = 0;
    this.#base = world;
    clearTimeout(this.#slow);
    const { worldId, ownId } = this.#state;
    let step = world;
    const waiting = this.#queued(worldId).filter((op) => {
      const next = op.sent && !isTraceable(op) ? step : applyWorldOp(step, op);
      const needed = next !== step;
      step = next;
      return needed;
    });
    this.#outbox = [...waiting, ...this.#outbox.filter((op) => op.world !== worldId && op.world === ownId)];
    this.#saveOutbox();
    this.#set({ ...step, status: "ready", error: null, offline: false });
    let known = world;
    for (const op of waiting) {
      this.#send(op, known);
      known = applyWorldOp(known, op);
    }
  }

  #withRecent() {
    const { bosses, past, games, activeGame, tracked } = this.#recent.reduce(applyWorldOp, this.#base);
    return { bosses, past, games, activeGame, tracked };
  }

  /** İşlemi yanıtı gelene kadar ekranda tutar; reddedilirse geri alır. */
  #hold(op, writing) {
    // Geçmişe yazılmayan olay ikinci kez uygulanınca yeniden sayılır; o yalnız bir kez gösterilir.
    if (op.silent || (op.type === "undo" && !Number.isFinite(op.at))) return;
    this.#recent.push(op);
    writing.then((written) => {
      const held = this.#recent.includes(op);
      this.#recent = this.#recent.filter((item) => item !== op);
      if (held && !written) this.#set(this.#withRecent());
    });
  }

  #saveOutbox() {
    if (!this.#offline) return;
    const text = JSON.stringify(this.#outbox);
    this.#saving = this.#saving.then(() => this.#storage.set(KEYS.outbox, text)).catch(console.error);
  }

  #saveCache() {
    if (!this.#offline || this.#cacheTimer || this.#state.status !== "ready") return;
    this.#cacheTimer = setTimeout(() => {
      this.#cacheTimer = null;
      const { status, uid, ownId, worldId, role, bosses, past, games, activeGame, tracked } = this.#state;
      if (status !== "ready") return;
      Promise.resolve(this.#storage.set(KEYS.cache, JSON.stringify({ uid, ownId, worldId, role, bosses, past, games, activeGame, tracked }))).catch(console.error);
    }, CACHE_MS);
  }

  // — Kurtarma —

  /** Kendi dünyanın kurtarma kodu. Cihaz değişince ya da uygulama silinince kayıtlar bu kodla geri gelir. `renew` eski kodu geçersiz kılar. */
  recoveryCode = async ({ renew = false } = {}) => {
    const { ownId } = this.#state;
    const code = await this.#secretCode("recovery", RECOVERY_LENGTH, renew);
    this.#recoverySeen(ownId);
    return code;
  };

  /**
   * Kendi dünyanın uzun kodunu verir, yoksa üretir. Kodun kopyası `private` altında durur, kod ise dünyayı gösterir.
   * `renew` verilirse eskisi silinip yenisi yazılır.
   */
  async #secretCode(kind, length, renew = false) {
    const { getDoc, doc, writeBatch } = this.#fs;
    const { ownId } = this.#state;
    if (!ownId) throw new TrackerError("not_ready", t("Bağlantı henüz hazır değil. Birazdan yeniden dene."));
    const { folder, name } = SECRETS[kind];
    const secret = doc(this.#db, "hunters", ownId, "private", name);
    try {
      const saved = await withTimeout(getDoc(secret));
      if (saved.exists() && !renew) return saved.data().code;
      const batch = writeBatch(this.#db);
      if (saved.exists()) {
        batch.delete(doc(this.#db, folder, saved.data().code)).delete(secret);
        await withTimeout(batch.commit());
        return await this.#secretCode(kind, length);
      }
      const code = createCode(this.#random, length);
      batch.set(doc(this.#db, folder, code), { hunterId: ownId });
      batch.set(secret, { code });
      await withTimeout(batch.commit());
      return code;
    } catch (error) {
      throw error instanceof TrackerError ? error : connectionError(error);
    }
  }

  // — Yayın —

  /** Yayın ekranının anahtarı (bkz. `streamUrl`). `renew` eski adresi kapatır. */
  streamKey = ({ renew = false } = {}) => this.#secretCode("stream", STREAM_LENGTH, renew);

  #recoverySeen(ownId) {
    this.#set({ remindRecovery: false });
    Promise.resolve(this.#storage.set(KEYS.saved, ownId)).catch(console.error);
  }

  /** Kod hiç alınmadıysa arayüz hatırlatır: cihazın verisi silinirse liste başka türlü geri gelmez. */
  async #checkRecovery(ownId) {
    if ((await this.#storage.get(KEYS.saved)) === ownId) return;
    const saved = await this.#fs.getDoc(this.#fs.doc(this.#db, "hunters", ownId, "private", "recovery"));
    if (ownId !== this.#state.ownId) return;
    if (saved.exists()) this.#recoverySeen(ownId);
    else if (this.#now() - Number((await this.#storage.get(KEYS.later)) ?? 0) > REMIND_MS) this.#set({ remindRecovery: true });
  }

  /** Hatırlatmayı bir hafta susturur. */
  remindLater = () => {
    this.#set({ remindRecovery: false });
    Promise.resolve(this.#storage.set(KEYS.later, String(this.#now()))).catch(console.error);
  };

  /** Koddaki dünyayı bu cihaza taşır. Bu cihazın şu anki listesi artık açılmaz; arayüz önce sorar. */
  recover = async (input) => {
    const { getDoc, setDoc, updateDoc, deleteDoc, doc } = this.#fs;
    const { uid, ownId } = this.#state;
    if (!uid) throw new TrackerError("not_ready", t("Bağlantı henüz hazır değil. Birazdan yeniden dene."));
    const code = cleanCode(input, RECOVERY_LENGTH);
    if (code.length !== RECOVERY_LENGTH) throw new TrackerError("bad_code", t("{n} karakterli kurtarma kodunu gir.", { n: RECOVERY_LENGTH }));
    let hunterId;
    try {
      const found = await withTimeout(getDoc(doc(this.#db, "recovery", code)));
      if (!found.exists()) throw new TrackerError("not_found", t("Bu kurtarma kodu bulunamadı."));
      ({ hunterId } = found.data());
      if (hunterId === ownId) throw new TrackerError("own_code", t("Bu kod zaten bu cihazdaki kayıtlara ait."));
      const claim = doc(this.#db, "hunters", hunterId, "claims", uid);
      await withTimeout(setDoc(claim, { code }));
      await withTimeout(updateDoc(this.#hunter(hunterId), { owner: uid }));
      deleteDoc(claim).catch(console.error);
    } catch (error) {
      throw error instanceof TrackerError ? error : connectionError(error);
    }
    this.closeInvite();
    // Geride kalan liste artık açılmaz ama sunucuda durur; "her şeyi sil" onu da bulsun.
    if (ownId) await this.#storage.set(KEYS.past, JSON.stringify([...(await this.#readList(KEYS.past)), ownId]));
    await this.#storage.set(KEYS.own, hunterId);
    this.#set({ ownId: hunterId });
    this.#recoverySeen(hunterId);
    await this.#goHome();
  };

  // — Silme —

  /**
   * Sunucudaki ve cihazdaki bütün verileri, sonra oturumu siler. Bağlantı yoksa hiçbir şey silinmeden hata verir.
   * Bittiğinde depo durmuştur: arayüz sayfayı yeniler ya da `start` çağırır.
   */
  deleteEverything = async () => {
    const { deleteDoc, doc, getDocFromServer } = this.#fs;
    const { uid, ownId, worldId } = this.#state;
    if (!uid || !ownId) throw new TrackerError("not_ready", t("Bağlantı henüz hazır değil. Birazdan yeniden dene."));
    try {
      await withTimeout(getDocFromServer(this.#hunter(ownId)));
    } catch (error) {
      throw connectionError(error);
    }
    this.stop();
    try {
      if (worldId && worldId !== ownId) await withTimeout(deleteDoc(doc(this.#db, "hunters", worldId, "members", uid)));
      for (const id of new Set([...(await this.#readList(KEYS.past)), uid, ownId])) await this.#erase(id, uid);
      await this.#sweepInvites(0);
    } catch (error) {
      this.start();
      throw connectionError(error);
    }
    clearTimeout(this.#cacheTimer);
    this.#cacheTimer = null;
    this.#outbox = [];
    await this.#saving;
    await Promise.resolve(this.#signOut?.()).catch(console.error); // Kayıtlar gitti; boş oturumun kalması silmeyi bozmaz.
    for (const key of Object.values(KEYS)) await this.#storage.remove(key);
    this.#set(FIRST_STATE);
  };

  async #erase(id, uid) {
    const { collection, doc, getDocFromServer, getDocsFromServer, writeBatch } = this.#fs;
    const world = await withTimeout(getDocFromServer(this.#hunter(id))).catch((error) => {
      if (isDenied(error)) return null;
      throw error;
    });
    if (world?.data()?.owner !== uid) return;
    const parts = await Promise.all(["bosses", "past", "members", "watchers"].map((name) => withTimeout(getDocsFromServer(collection(this.#db, "hunters", id, name)))));
    const refs = parts.flatMap((part) => part.docs.map((item) => item.ref));
    for (let start = 0; start < refs.length; start += 400) {
      const batch = writeBatch(this.#db);
      refs.slice(start, start + 400).forEach((ref) => batch.delete(ref));
      await withTimeout(batch.commit());
    }
    // Liste belgesi en son gider: yarıda kalırsa yeniden denenebilsin.
    const batch = writeBatch(this.#db);
    for (const { folder, name } of Object.values(SECRETS)) {
      const secret = doc(this.#db, "hunters", id, "private", name);
      const saved = await withTimeout(getDocFromServer(secret));
      if (saved.exists()) batch.delete(doc(this.#db, folder, saved.data().code)).delete(secret);
    }
    batch.delete(this.#hunter(id));
    await withTimeout(batch.commit());
  }

  async #readList(key) {
    try {
      const list = JSON.parse((await this.#storage.get(key)) ?? "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  /** Bu cihazın ürettiği, süresi geçmiş davet kodlarını sunucudan siler. */
  #sweepInvites(age = CODE_MINUTES * 60_000) {
    return this.#dropInvites((invite) => this.#now() - invite.at >= age);
  }

  async #dropInvites(match) {
    const { deleteDoc, doc } = this.#fs;
    const old = (await this.#readList(KEYS.invites)).filter(match);
    if (!old.length) return;
    await Promise.all(old.map(({ code }) => withTimeout(deleteDoc(doc(this.#db, "pairing_sessions", code))).catch((error) => {
      if (!isDenied(error)) throw error; // başkası o kodu yeniden üretmiş
    })));
    const gone = new Set(old.map(({ code }) => code));
    await this.#storage.set(KEYS.invites, JSON.stringify((await this.#readList(KEYS.invites)).filter(({ code }) => !gone.has(code))));
  }

  // — Eşleşme —

  /** Kendi dünyana davet kodu üretir. Kod sunucuya yazıldıktan sonra döner; yazılamazsa hata verir. */
  share = async (role) => {
    const { setDoc, doc, serverTimestamp } = this.#fs;
    for (let attempt = 0; attempt < 3; attempt++) {
      const code = createCode(this.#random);
      try {
        await withTimeout(setDoc(doc(this.#db, "pairing_sessions", code), {
          hunterId: this.#state.ownId,
          owner: this.#state.uid,
          role: role === "editor" ? "editor" : "observer",
          // Süre sunucu saatine göre işler; cihazın saati yanlış olsa da kod çalışır.
          createdAt: serverTimestamp(),
        }));
        await this.#storage.set(KEYS.invites, JSON.stringify([...(await this.#readList(KEYS.invites)), { code, at: this.#now() }]));
        this.#sweepInvites().catch(console.error);
        return { code, role, expiresAt: this.#now() + CODE_MINUTES * 60_000 };
      } catch (error) {
        // Kod o sırada kullanılıyorsa üzerine yazma reddedilir; başka bir kod denenir.
        if (!isDenied(error)) throw connectionError(error);
      }
    }
    throw new TrackerError("share_failed", t("Kod oluşturulamadı. Yeniden dene."));
  };

  /**
   * Paylaşma ekranını açar; kod `state.invite` içindedir. Ekran açık kaldıkça geçerli bir kod vardır: süresi dolmadan yenisi alınır.
   * O sırada eskisini yazan da girebilsin diye eski kod kendi süresini doldurur. `closeInvite` hepsini siler, bağlananlar kalır.
   */
  openInvite = async (role) => {
    this.closeInvite();
    const sharing = { role, codes: [], endsAt: 0, busy: false };
    this.#sharing = sharing;
    try {
      await this.#issueInvite(sharing);
    } catch (error) {
      if (this.#sharing === sharing) this.closeInvite();
      throw error;
    }
    if (this.#sharing === sharing) sharing.timer = setInterval(() => this.#keepInvite(sharing), INVITE_CHECK_MS);
  };

  async #issueInvite(sharing) {
    const erase = await Promise.resolve(this.#eraser?.()).catch(() => null);
    const { code, role, expiresAt } = await this.share(sharing.role);
    // Kod hazırlanırken ekran kapandı.
    if (this.#sharing !== sharing) return this.#dropInvites((invite) => invite.code === code);
    sharing.codes.push({ code, erase });
    sharing.endsAt = expiresAt;
    this.#set({ invite: { code, role } });
  }

  async #keepInvite(sharing) {
    if (sharing.busy || this.#now() < sharing.endsAt - INVITE_EARLY_MS) return;
    sharing.busy = true;
    try {
      await this.#issueInvite(sharing);
    } catch (error) {
      // Süre dolana kadar yeniden denenir; dolduysa ekranda çalışmayan kod kalmasın.
      if (this.#sharing === sharing && this.#now() >= sharing.endsAt) {
        this.closeInvite();
        this.#notify("error", error.message);
      }
    }
    sharing.busy = false;
  }

  /** Paylaşma ekranı kapandı: kodları siler. Sayfanın kendisi kapanıyorsa `leaving` verilir. */
  closeInvite = ({ leaving = false } = {}) => {
    const sharing = this.#sharing;
    if (!sharing) return;
    this.#sharing = null;
    clearInterval(sharing.timer);
    if (leaving) sharing.codes.forEach(({ code, erase }) => erase?.(`pairing_sessions/${code}`));
    const codes = new Set(sharing.codes.map(({ code }) => code));
    this.#dropInvites((invite) => codes.has(invite.code)).catch(console.error);
    this.#set({ invite: null });
  };

  /** Koddaki dünyaya katılır ve o dünyayı açar. */
  connect = async (input) => {
    const { getDoc, setDoc, deleteDoc, doc } = this.#fs;
    const { ownId, uid, worldId } = this.#state;
    if (!uid) throw new TrackerError("not_ready", t("Bağlantı henüz hazır değil. Birazdan yeniden dene."));
    if (!isCompleteCode(input)) throw new TrackerError("bad_code", t("6 karakterli kodu gir."));
    const code = cleanCode(input);
    const session = await withTimeout(getDoc(doc(this.#db, "pairing_sessions", code))).catch((error) => {
      if (isDenied(error)) return null;
      throw connectionError(error);
    });
    if (!session?.exists()) throw new TrackerError("not_found", t("Kod bulunamadı ya da süresi doldu."));
    const { hunterId, role } = session.data();
    if (hunterId === ownId) throw new TrackerError("own_code", t("Bu kod kendi listene ait."));
    try {
      await withTimeout(setDoc(doc(this.#db, "hunters", hunterId, "members", uid), {
        role, code, device: this.#device, joinedAt: this.#now(),
      }));
    } catch (error) {
      if (isDenied(error)) throw new TrackerError("expired", t("Bu kodun süresi dolmuş. Yeni bir kod iste."));
      throw connectionError(error);
    }
    await this.#storage.set(KEYS.role, role);
    await this.#storage.set(KEYS.world, hunterId);
    this.#listen(hunterId, normalizeRole(role));
    if (worldId !== ownId && worldId !== hunterId) deleteDoc(doc(this.#db, "hunters", worldId, "members", uid)).catch(console.error);
    return { role: normalizeRole(role) };
  };

  /** Bağlı dünyadan ayrılır ve kendi dünyana döner. */
  disconnect = async () => {
    const { deleteDoc, doc } = this.#fs;
    const { worldId, uid } = this.#state;
    if (this.isOwnWorld) return;
    await this.#goHome();
    deleteDoc(doc(this.#db, "hunters", worldId, "members", uid)).catch(console.error);
  };

  /** Dünyana bağlı bir cihazın erişimini kaldırır. Davet kodları da silinir; yoksa aynı kodla geri girebilir. Paylaşma ekranı açıksa yeni kod gelir. */
  removeMember = (memberUid) => {
    const { deleteDoc, doc } = this.#fs;
    return this.#write(async () => {
      await this.#sweepInvites(0);
      await deleteDoc(doc(this.#db, "hunters", this.#state.ownId, "members", memberUid));
      const sharing = this.#sharing;
      if (sharing) await this.#issueInvite(sharing).catch(() => this.#sharing === sharing && this.closeInvite());
    });
  };

  async #goHome() {
    this.#stopListening();
    await this.#storage.remove(KEYS.world);
    await this.#storage.remove(KEYS.role);
    this.#listen(this.#state.ownId, "owner");
  }

  #leave(message) {
    this.#goHome().catch(console.error);
    this.#notify("error", message);
  }

  // — Bosslar —

  /**
   * Boss ekler. Yazılan ad tek bir bilinen bossa uyuyorsa onun tam adı kullanılır; seçilen oyun değişmez.
   * `exact` verilirse ad tamamlanmaz.
   */
  addBoss = (typed, game, { exact = false } = {}) => {
    const wantedGame = game ? gameId(game) : null;
    const known = exact ? null : resolveBoss(typed, wantedGame ?? undefined, { prefer: ownGames(this.#state) });
    const wanted = known?.name ?? String(typed).trim().slice(0, 120);
    if (!wanted) throw new TrackerError("empty", t("Boss adını yaz."));
    const target = wantedGame ?? known?.game ?? gameId("");
    const id = bossId(target, wanted);
    const name = id === roadId(target) ? ROAD : wanted;
    const gameTitle = isKnownGame(target) ? null : String(game || "Diğer").trim().slice(0, 80);
    const existing = this.#find(id);
    if (existing && (existing.added || existing.deaths > 0 || existing.slain)) {
      throw new TrackerError("duplicate", t("{name} zaten listende.", { name: existing.name }));
    }
    if (!existing && this.#state.bosses.length >= BOSS_LIMIT) {
      throw new TrackerError("limit", t("Bir listede en çok {n} boss durabilir. Kullanmadıklarını sil.", { n: BOSS_LIMIT }));
    }
    const boss = { id, name, game: target, gameTitle };
    this.#do("add", boss);
    return boss;
  };

  addDeath = (boss) => {
    this.#do("death", boss);
  };

  /** Yanlış sayılan son ölümü sayaçtan ve geçmişten çıkarır. */
  undoDeath = (boss) => {
    const current = this.#find(boss.id);
    if (!current?.deaths) return;
    this.#do("undo", boss, current.history.findLast((event) => event.kind === "died")?.at ?? null);
  };

  /**
   * Ölüm sayısını elle yazar. Sayının kendisi değil aradaki fark gönderilir; o sırada başka cihazda sayılan ölüm kaybolmaz.
   * Sayı küçülünce geçmişteki fazla ölümler de gider, en yenisinden başlayarak.
   */
  setDeaths = (boss, deaths) => {
    const current = this.#find(boss.id);
    const by = Math.min(DEATH_LIMIT, Math.max(0, Math.floor(deaths))) - (current?.deaths ?? 0);
    if (!by) return; // sayı değişmedi ya da yazılan bir sayı değil
    const died = by < 0 ? current.history.filter((event) => event.kind === "died") : [];
    const { id, name, game, gameTitle = null } = boss;
    // Geçmişe yazılmaz (`silent`): uygulanıp uygulanmadığı sonradan anlaşılamaz, o yüzden ikinci kez gönderilmez.
    this.#apply({ type: "count", boss: { id, name, game, gameTitle }, by, gone: died.slice(current ? current.deaths + by : 0), at: this.#eventTime(), silent: true });
  };

  slay = (boss) => {
    if (this.#find(boss.id)?.slain) return;
    this.#do("slay", boss);
    if (this.#state.tracked === boss.id) this.track(null);
  };

  restore = (boss) => {
    if (this.#find(boss.id)?.slain) this.#do("restore", boss);
  };

  addSeconds = (boss, seconds) => {
    const added = Math.round(seconds);
    if (!(added > 0)) return;
    const { id, name, game, gameTitle = null } = boss;
    const op = { type: "time", boss: { id, name, game, gameTitle }, until: (this.#find(id)?.seconds ?? 0) + added };
    const writing = this.#save(boss, { seconds: this.#fs.increment(added) });
    if (!this.#live) return;
    this.#hold(op, writing);
    this.#set(applyWorldOp(this.#state, op));
  };

  /** Bossun notunu yazar; boş metin notu siler. */
  setNote = (boss, text) => {
    const note = String(text).trim().slice(0, NOTE_LIMIT);
    const { id, name, game, gameTitle = null } = boss;
    if (note === (this.#find(id)?.note ?? "")) return;
    this.#apply({ type: "note", boss: { id, name, game, gameTitle }, note, at: this.#eventTime() });
  };

  /** Kaydı siler. Bilinen bosslar kütüphanede sıfırlanmış olarak kalır. */
  removeBoss = (id) => {
    if (this.#state.tracked === id) this.track(null);
    return this.#do("remove", this.#find(id) ?? { id });
  };

  #do(type, { id, name, game, gameTitle = null }, at = this.#eventTime()) {
    // Geçmiş çok uzarsa belge sınırına dayanmasın: sayaçlar artmaya devam eder, yeni olay yazılmaz.
    const silent = (this.#find(id)?.history.length ?? 0) >= HISTORY_LIMIT && type !== "undo";
    return this.#apply({ type, boss: { id, name, game, gameTitle }, at, silent });
  }

  /** İşlemi listeye uygular ve gönderir; bağlantı yoksa sıraya koyar. Yazılırsa ya da sıradaysa `true` döner. */
  #apply(action) {
    if (!this.#allowed()) return Promise.resolve(false);
    const op = { ...action, world: this.#state.worldId };
    if (this.#offline) this.#outbox.push(op);
    const sending = this.#live ? this.#send(op, this.#state) : Promise.resolve(true);
    this.#saveOutbox();
    // Peş peşe basılırsa ikinci basış güncel sayıyı görür; yoksa aynı ölüm iki kez geri alınır.
    this.#set(applyWorldOp(this.#state, op));
    return sending;
  }

  /** `world`: sunucunun bu işlemden önceki hâli. */
  #send(op, world) {
    op.sent = true;
    const writing = this.#sendWorldOp(op, world) ?? this.#sendBossOp(op, world.bosses.find((boss) => boss.id === op.boss.id));
    this.#hold(op, writing);
    if (this.#offline) {
      this.#sending.set(op, this.#now());
      this.#watchNetwork();
      writing.finally(() => {
        this.#sending.delete(op);
        this.#outbox = this.#outbox.filter((item) => item !== op);
        this.#saveOutbox();
      });
    }
    return writing;
  }

  #sendWorldOp(op, { bosses, past, activeGame, tracked }) {
    const { writeBatch, deleteField } = this.#fs;
    switch (op.type) {
      case "game-add": {
        const { id, ...game } = op.game;
        return this.#updateWorld({ [`games.${id}`]: game });
      }
      case "game-remove": return this.#write(async () => {
        const gone = bosses.filter((boss) => boss.game === op.id);
        const changes = { [`games.${op.id}`]: deleteField() };
        if (activeGame === op.id) changes.activeGame = null;
        if (gone.some((boss) => boss.id === tracked)) changes.tracked = null;
        const hunter = this.#hunter(op.world);
        const refs = [...gone.map((boss) => this.#boss(boss.id, op.world)), ...past.filter((boss) => boss.game === op.id).map((boss) => this.#past(boss, op.world))];
        for (let start = 0; start === 0 || start < refs.length; start += 400) {
          const batch = writeBatch(this.#db);
          for (const ref of refs.slice(start, start + 400)) batch.delete(ref);
          if (start + 400 >= refs.length) batch.update(hunter, changes);
          await batch.commit();
        }
      });
      case "run": return this.#write(async () => {
        const ending = endingRun(bosses, op);
        for (let start = 0; start < ending.length; start += 200) {
          const batch = writeBatch(this.#db);
          for (const boss of ending.slice(start, start + 200)) {
            const { id, ...record } = boss;
            batch.set(this.#past({ id, endedAt: op.at }, op.world), { ...record, endedAt: op.at });
            const fresh = freshBoss(boss);
            if (fresh) batch.update(this.#boss(id, op.world), { deaths: 0, slain: false, slainAt: null, seconds: 0, added: fresh.added, history: [] });
            else batch.delete(this.#boss(id, op.world));
          }
          if (start === 0 && ending.some((boss) => boss.id === tracked)) batch.update(this.#hunter(op.world), { tracked: null });
          await batch.commit();
        }
      });
      case "select": return this.#updateWorld({ activeGame: op.id });
      case "track":
        if (op.boss && !bosses.some((boss) => boss.id === op.boss.id)) this.#save(op.boss, {}, null);
        return this.#updateWorld({ tracked: op.boss?.id ?? null });
      default: return null;
    }
  }

  #sendBossOp(op, current) {
    const { increment, arrayUnion, arrayRemove, deleteDoc } = this.#fs;
    const event = (kind) => (op.silent ? {} : { history: arrayUnion({ kind, at: op.at }) });
    const changes = {
      add: () => ({ added: true }),
      note: () => ({ note: op.note }),
      death: () => ({ deaths: increment(1), ...event("died") }),
      undo: () => {
        const last = current && diedEvent(current, op.at);
        return { deaths: increment(-1), ...(last && { history: arrayRemove(last) }) };
      },
      count: () => ({ deaths: increment(Math.max(op.by, -(current?.deaths ?? 0))), ...(op.gone.length && { history: arrayRemove(...op.gone) }) }),
      slay: () => ({ slain: true, slainAt: op.at, ...event("slain") }),
      restore: () => ({ slain: false, slainAt: null, added: keepsPlace(op.boss), ...event("restored") }),
    }[op.type]?.();
    // `null`: sunucuda henüz yok. Ekrandaki listede görünse de belge güncellenmez, oluşturulur.
    return changes ? this.#save(op.boss, changes, current ?? null) : this.#write(() => deleteDoc(this.#boss(op.boss.id)));
  }

  #save(boss, changes, current = this.#find(boss.id)) {
    const { setDoc, updateDoc } = this.#fs;
    if (current) return this.#write(() => updateDoc(this.#boss(boss.id), changes));
    const { name, game, gameTitle = null } = boss;
    return this.#write(() => setDoc(this.#boss(boss.id), {
      name, game, gameTitle, deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, history: [], createdAt: this.#now(), ...changes,
    }, { merge: true }));
  }

  // — Oyunlar ve takip —

  /** Oyunu kütüphaneye ekler. Listede olmayan oyunun görselleri ve renkleri `look` ile verilir. */
  addGame = (title, look = null) => {
    const clean = String(title).trim().slice(0, 80);
    if (!clean) throw new TrackerError("empty", t("Oyun adını yaz."));
    const id = gameId(clean);
    if (this.#state.games.some((game) => game.id === id)) throw new TrackerError("duplicate", t("Bu oyun zaten kütüphanende."));
    const wanted = typeof look === "string" ? { cover: look } : look ?? {};
    const saved = cleanLook(wanted);
    if ((wanted.cover && !saved.cover) || (wanted.hero && !saved.hero)) throw new TrackerError("bad_cover", t("Görsel adresi https:// ile başlamalı."));
    this.#apply({ type: "game-add", game: { id, title: isKnownGame(id) ? null : clean, ...saved, addedAt: this.#now() } });
    return id;
  };

  /** Oyunu baştan başlatır: şimdiye kadarki sayılar biten tur olarak durur, bosslar sıfırdan sayılır. */
  startRun = (id) => {
    const op = { type: "run", id, at: this.#eventTime() };
    return endingRun(this.#state.bosses, op).length ? this.#apply(op) : Promise.resolve(false);
  };

  /** Oyunu ve o oyundaki bütün boss kayıtlarını, eski turlarıyla birlikte siler. */
  removeGame = (id) => this.#apply({ type: "game-remove", id });

  setActiveGame = (id) => this.#apply({ type: "select", id });

  /** Takip edilen bossu seçer; `null` takibi bırakır. */
  track = (boss) => {
    const { id, name, game, gameTitle = null } = boss ?? {};
    return this.#apply({ type: "track", boss: boss ? { id, name, game, gameTitle } : null, at: this.#eventTime() });
  };

  // — Yedek —

  /** Açık listenin dosyaya yazılacak hâli. */
  backup = () => makeBackup(this.#state, this.#now());

  /** Yedekteki oyunları ve bossları listeye yazar: aynı bossun kaydı yedektekiyle değişir, yedekte olmayanlara dokunulmaz. */
  restoreBackup = async ({ games, bosses, past = [] }) => {
    const { getDocFromServer, writeBatch } = this.#fs;
    if (!this.canEdit || !this.#live) throw new TrackerError("not_ready", t("Bağlantı henüz hazır değil. Birazdan yeniden dene."));
    const { worldId } = this.#state;
    if (new Set([...this.#state.bosses, ...bosses].map((boss) => boss.id)).size > BOSS_LIMIT) {
      throw new TrackerError("limit", t("Bir listede en çok {n} boss durabilir.", { n: BOSS_LIMIT }));
    }
    try {
      // Bağlantı yoksa baştan durur; yoksa yazılanlar sırada bekler ve sonradan habersizce gelir.
      await withTimeout(getDocFromServer(this.#hunter(worldId)));
      this.#recent = []; // yanıtı beklenen bir ölüm, yedekten gelen sayının üzerine eklenip kalmasın
      let batch = writeBatch(this.#db);
      let [count, events] = [0, 0];
      const send = async () => {
        if (count) await withTimeout(batch.commit(), 30_000);
        batch = writeBatch(this.#db);
        count = events = 0;
      };
      for (const { id, ...boss } of [...bosses, ...past]) {
        if (count === 400 || events + boss.history.length > BATCH_EVENTS) await send();
        batch.set(boss.endedAt ? this.#past({ id, endedAt: boss.endedAt }, worldId) : this.#boss(id, worldId), boss);
        count++;
        events += boss.history.length;
      }
      if (games.length) {
        batch.update(this.#hunter(worldId), Object.fromEntries(games.map(({ id, ...game }) => [`games.${id}`, game])));
        count++;
      }
      await send();
    } catch (error) {
      throw connectionError(error);
    }
  };

  #updateWorld(changes) {
    return this.#write(() => this.#fs.updateDoc(this.#hunter(this.#state.worldId), changes));
  }

  // — Yardımcılar —

  #allowed() {
    if (this.canEdit) return true;
    this.#notify("error", this.#state.role === "observer" ? t("Gözlemci olarak değişiklik yapamazsın.") : t("Bağlantı henüz hazır değil."));
    return false;
  }

  /** Yazma çevrimdışıyken bekler, bağlantı gelince gider. Reddedilirse kullanıcıya söylenir. */
  async #write(action) {
    if (!this.#allowed()) return false;
    if (!this.#live) {
      this.#notify("error", t("Bu işlem için internet gerekiyor."));
      return false;
    }
    try {
      await action();
      return true;
    } catch (error) {
      console.error(error);
      this.#notify("error", isDenied(error) ? t("Bu değişikliğe iznin yok.") : t("Değişiklik kaydedilemedi. Yeniden dene."));
      return false;
    }
  }

  /** `arrayUnion` birebir aynı kaydı bir kez yazar; peş peşe iki ölüm aynı milisaniyeye düşmesin. */
  #eventTime() {
    this.#lastEvent = Math.max(this.#now(), this.#lastEvent + 1);
    return this.#lastEvent;
  }

  #hunter(id) {
    return this.#fs.doc(this.#db, "hunters", id);
  }

  #boss(id, world = this.#state.worldId) {
    return this.#fs.doc(this.#db, "hunters", world, "bosses", id);
  }

  #past(boss, world) {
    return this.#fs.doc(this.#db, "hunters", world, "past", pastKey(boss));
  }

  #find(id) {
    return this.#state.bosses.find((boss) => boss.id === id);
  }

  #set(patch) {
    this.#state = { ...this.#state, ...patch };
    if (this.#state.offline) this.#watchNetwork();
    this.#saveCache();
    for (const listener of this.#listeners) listener();
  }

  #notify(type, message) {
    for (const listener of this.#noticeListeners) listener({ type, message });
  }
}

const connectionError = (error) => {
  console.error(error);
  return new TrackerError("network", t("Sunucuya ulaşılamadı. Bağlantını kontrol et."));
};

/** Firestore çevrimdışıyken yazma sözü hiç bitmez; kullanıcı bekleyen işlemlerde sonsuza dek beklemesin. */
function withTimeout(promise, ms = 12_000) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), ms); }),
  ]).finally(() => clearTimeout(timer));
}
