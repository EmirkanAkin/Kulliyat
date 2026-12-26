import { bossId, resolveBoss } from "./catalog.js";
import { gameId, gameInfo, isKnownGame } from "./games.js";
import { convertLegacy } from "./legacy.js";
import { CODE_MINUTES, cleanCode, createCode, isCompleteCode, normalizeRole } from "./pairing.js";

const KEYS = { own: "hunter_id", world: "paired_hunter_id", role: "paired_role" };
const RETRY_MS = 5000;
const HISTORY_LIMIT = 2000;

const EMPTY_WORLD = { bosses: [], games: [], activeGame: null, tracked: null, members: [] };

export class TrackerError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const isDenied = (error) => error?.code === "permission-denied";

const readBoss = (snapshot) => {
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
    history: data.history ?? [],
    createdAt: data.createdAt ?? 0,
  };
};

/**
 * Üç uygulamanın ortak veri katmanı. Firebase işlevlerini, oturum açmayı ve yerel depoyu dışarıdan alır;
 * bu yüzden web, Electron ve React Native'de aynı kod çalışır.
 *
 * Her boss ayrı belgedir ve ölümler `increment` ile yazılır: iki cihaz aynı anda yazınca kayıt kaybolmaz.
 */
export class TrackerStore {
  #fs; #db; #signIn; #storage; #device; #random; #now;
  #state = { status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", ...EMPTY_WORLD };
  #listeners = new Set();
  #noticeListeners = new Set();
  #unsubscribe = [];
  #retry = null;
  #run = 0;
  #lastEvent = 0;

  constructor({ fs, db, signIn, storage, device, random, now = Date.now }) {
    this.#fs = fs;
    this.#db = db;
    this.#signIn = signIn;
    this.#storage = storage;
    this.#device = device;
    this.#random = random;
    this.#now = now;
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
    this.#set({ status: "loading", error: null });
    try {
      const uid = await this.#signIn();
      const ownId = await this.#openOwnWorld(uid);
      if (run !== this.#run) return;
      this.#set({ uid, ownId });
      await this.syncWorld();
    } catch (error) {
      if (run !== this.#run) return;
      console.error(error);
      this.#set({ status: "error", error: "Bağlantı kurulamadı. Yeniden deneniyor…" });
      this.#retry = setTimeout(this.start, RETRY_MS);
    }
  };

  stop = () => {
    this.#run++;
    clearTimeout(this.#retry);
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
    if (!(await getDoc(this.#hunter(uid))).exists()) {
      await setDoc(this.#hunter(uid), { owner: uid, version: 2, games: {}, activeGame: null, tracked: null, createdAt: this.#now() });
    }
    await this.#storage.set(KEYS.own, uid);
    return uid;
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
    this.#set({ ...EMPTY_WORLD, worldId, role, status: "loading", error: null });

    const waiting = new Set(["hunter", "bosses"]);
    const arrived = (name, patch) => {
      waiting.delete(name);
      this.#set(waiting.size ? patch : { ...patch, status: "ready", error: null });
    };
    const failed = (error) => {
      if (this.#state.worldId !== worldId) return;
      console.error(error);
      if (!own && isDenied(error)) {
        this.#leave("Bu dünyayla bağlantın sona ermiş. Dünyanın sahibinden yeni bir kod iste.");
      } else {
        this.#stopListening();
        this.#set({ status: "error", error: "Veriler alınamadı. Yeniden deneniyor…" });
        this.#retry = setTimeout(this.start, RETRY_MS);
      }
    };

    this.#unsubscribe = [
      onSnapshot(this.#hunter(worldId), (snapshot) => {
        const data = snapshot.data() ?? {};
        arrived("hunter", {
          games: Object.entries(data.games ?? {})
            .map(([id, game]) => ({ id, title: gameInfo(id, game.title).title, cover: game.cover ?? null, addedAt: game.addedAt ?? 0 }))
            .sort((a, b) => a.addedAt - b.addedAt),
          activeGame: data.activeGame ?? null,
          tracked: data.tracked ?? null,
        });
      }, failed),
      onSnapshot(collection(this.#db, "hunters", worldId, "bosses"), (snapshot) => {
        arrived("bosses", {
          bosses: snapshot.docs.map(readBoss).sort((a, b) => a.createdAt - b.createdAt || a.name.localeCompare(b.name)),
        });
      }, failed),
    ];
    if (own) {
      this.#unsubscribe.push(onSnapshot(collection(this.#db, "hunters", worldId, "members"), (snapshot) => {
        this.#set({ members: snapshot.docs.map((item) => ({ uid: item.id, ...item.data() })).sort((a, b) => a.joinedAt - b.joinedAt) });
      }, failed));
    } else {
      // Sahip bağlantıyı kaldırırsa ya da rolü değişirse bu cihaz hemen öğrenir.
      this.#unsubscribe.push(onSnapshot(doc(this.#db, "hunters", worldId, "members", this.#state.uid), (snapshot) => {
        if (!snapshot.exists()) {
          if (!snapshot.metadata?.fromCache) this.#leave("Bu dünyayla bağlantın sona ermiş. Dünyanın sahibinden yeni bir kod iste.");
        } else if (normalizeRole(snapshot.data().role) !== this.#state.role) {
          this.#set({ role: normalizeRole(snapshot.data().role) });
        }
      }, failed));
    }
  }

  #stopListening() {
    for (const unsubscribe of this.#unsubscribe) unsubscribe();
    this.#unsubscribe = [];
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
        return { code, role, expiresAt: this.#now() + CODE_MINUTES * 60_000 };
      } catch (error) {
        // Kod o sırada kullanılıyorsa üzerine yazma reddedilir; başka bir kod denenir.
        if (!isDenied(error)) throw connectionError(error);
      }
    }
    throw new TrackerError("share_failed", "Kod oluşturulamadı. Yeniden dene.");
  };

  /** Koddaki dünyaya katılır ve o dünyayı açar. */
  connect = async (input) => {
    const { getDoc, setDoc, deleteDoc, doc } = this.#fs;
    const { ownId, uid, worldId } = this.#state;
    if (!uid) throw new TrackerError("not_ready", "Bağlantı henüz hazır değil. Birazdan yeniden dene.");
    if (!isCompleteCode(input)) throw new TrackerError("bad_code", "6 karakterli mühür kodunu gir.");
    const code = cleanCode(input);
    const session = await withTimeout(getDoc(doc(this.#db, "pairing_sessions", code))).catch((error) => {
      if (isDenied(error)) return null;
      throw connectionError(error);
    });
    if (!session?.exists()) throw new TrackerError("not_found", "Mühür bulunamadı ya da süresi doldu.");
    const { hunterId, role } = session.data();
    if (hunterId === ownId) throw new TrackerError("own_code", "Bu kod kendi dünyana ait.");
    try {
      await withTimeout(setDoc(doc(this.#db, "hunters", hunterId, "members", uid), {
        role, code, device: this.#device, joinedAt: this.#now(),
      }));
    } catch (error) {
      if (isDenied(error)) throw new TrackerError("expired", "Bu kodun süresi dolmuş. Yeni bir kod iste.");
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

  /** Dünyana bağlı bir cihazın erişimini kaldırır. */
  removeMember = (memberUid) => {
    const { deleteDoc, doc } = this.#fs;
    return this.#write(() => deleteDoc(doc(this.#db, "hunters", this.#state.ownId, "members", memberUid)));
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
    const known = exact ? null : resolveBoss(typed, wantedGame ?? undefined);
    const name = known?.name ?? String(typed).trim().slice(0, 120);
    if (!name) throw new TrackerError("empty", "Boss adını yaz.");
    const target = wantedGame ?? known?.game ?? gameId("");
    const id = bossId(target, name);
    const gameTitle = isKnownGame(target) ? null : String(game || "Diğer").trim().slice(0, 80);
    const existing = this.#find(id);
    if (existing && (existing.added || existing.deaths > 0 || existing.slain)) {
      throw new TrackerError("duplicate", `${existing.name} zaten listende.`);
    }
    this.#save({ id, name, game: target, gameTitle }, { added: true });
    return { id, name, game: target, gameTitle };
  };

  addDeath = (boss) => {
    const { increment, arrayUnion } = this.#fs;
    this.#save(boss, { deaths: increment(1), history: arrayUnion({ kind: "died", at: this.#eventTime() }) });
  };

  /** Yanlış sayılan son ölümü sayaçtan ve geçmişten çıkarır. */
  undoDeath = (boss) => {
    const { increment, arrayRemove } = this.#fs;
    const current = this.#find(boss.id);
    if (!current?.deaths) return;
    const last = current.history.findLast((event) => event.kind === "died");
    this.#save(boss, { deaths: increment(-1), ...(last && { history: arrayRemove(last) }) });
    // Peş peşe basılırsa ikinci basış güncel sayıyı görsün; yoksa aynı ölüm iki kez geri alınır.
    if (!this.canEdit) return;
    const updated = { ...current, deaths: current.deaths - 1, history: current.history.filter((event) => event !== last) };
    this.#set({ bosses: this.#state.bosses.map((item) => (item.id === boss.id ? updated : item)) });
  };

  slay = (boss) => {
    if (this.#find(boss.id)?.slain) return;
    const at = this.#eventTime();
    this.#save(boss, { slain: true, slainAt: at, history: this.#fs.arrayUnion({ kind: "slain", at }) });
    if (this.#state.tracked === boss.id) this.track(null);
  };

  restore = (boss) => {
    if (!this.#find(boss.id)?.slain) return;
    this.#save(boss, { slain: false, slainAt: null, added: true, history: this.#fs.arrayUnion({ kind: "restored", at: this.#eventTime() }) });
  };

  addSeconds = (boss, seconds) => {
    if (seconds > 0) this.#save(boss, { seconds: this.#fs.increment(Math.round(seconds)) });
  };

  /** Kaydı siler. Bilinen bosslar kütüphanede sıfırlanmış olarak kalır. */
  removeBoss = (id) => {
    const { deleteDoc } = this.#fs;
    if (this.#state.tracked === id) this.track(null);
    return this.#write(() => deleteDoc(this.#boss(id)));
  };

  #save(boss, changes) {
    const { setDoc, updateDoc } = this.#fs;
    const current = this.#find(boss.id);
    if (current) {
      // Geçmiş çok uzarsa belge sınırına dayanmasın: sayaçlar artmaya devam eder, yeni olay yazılmaz.
      const { history: _, ...rest } = changes;
      this.#write(() => updateDoc(this.#boss(boss.id), current.history.length < HISTORY_LIMIT ? changes : rest));
      return;
    }
    const { name, game, gameTitle = null } = boss;
    this.#write(() => setDoc(this.#boss(boss.id), {
      name, game, gameTitle, deaths: 0, slain: false, slainAt: null, seconds: 0, added: false, history: [], createdAt: this.#now(), ...changes,
    }, { merge: true }));
  }

  // — Oyunlar ve takip —

  addGame = (title, cover = null) => {
    const clean = String(title).trim().slice(0, 80);
    if (!clean) throw new TrackerError("empty", "Oyun adını yaz.");
    const id = gameId(clean);
    if (this.#state.games.some((game) => game.id === id)) throw new TrackerError("duplicate", "Bu oyun zaten kütüphanende.");
    if (cover && !/^https:\/\/\S+$/.test(cover)) throw new TrackerError("bad_cover", "Kapak adresi https:// ile başlamalı.");
    this.#updateWorld({ [`games.${id}`]: { title: isKnownGame(id) ? null : clean, cover: cover?.slice(0, 500) || null, addedAt: this.#now() } });
    return id;
  };

  /** Oyunu ve o oyundaki bütün boss kayıtlarını siler. */
  removeGame = (id) => {
    const { writeBatch, deleteField } = this.#fs;
    return this.#write(async () => {
      const targets = this.#state.bosses.filter((boss) => boss.game === id);
      const world = { [`games.${id}`]: deleteField() };
      if (this.#state.activeGame === id) world.activeGame = null;
      if (targets.some((boss) => boss.id === this.#state.tracked)) world.tracked = null;
      await this.#deleteAll(targets, (batch) => batch.update(this.#hunter(this.#state.worldId), world), writeBatch);
    });
  };

  /** Bütün oyun ve boss kayıtlarını siler. */
  reset = () => {
    const { writeBatch } = this.#fs;
    return this.#write(() =>
      this.#deleteAll(this.#state.bosses, (batch) => batch.update(this.#hunter(this.#state.worldId), { games: {}, activeGame: null, tracked: null }), writeBatch),
    );
  };

  async #deleteAll(bosses, finish, writeBatch) {
    for (let start = 0; start === 0 || start < bosses.length; start += 400) {
      const batch = writeBatch(this.#db);
      for (const boss of bosses.slice(start, start + 400)) batch.delete(this.#boss(boss.id));
      if (start + 400 >= bosses.length) finish(batch);
      await batch.commit();
    }
  }

  setActiveGame = (id) => this.#updateWorld({ activeGame: id });

  /** Takip edilen bossu seçer; `null` takibi bırakır. */
  track = (boss) => {
    if (boss && !this.#find(boss.id)) this.#save(boss, {});
    return this.#updateWorld({ tracked: boss?.id ?? null });
  };

  #updateWorld(changes) {
    return this.#write(() => this.#fs.updateDoc(this.#hunter(this.#state.worldId), changes));
  }

  // — Yardımcılar —

  /** Yazma çevrimdışıyken bekler, bağlantı gelince gider. Reddedilirse kullanıcıya söylenir. */
  async #write(action) {
    if (!this.canEdit) {
      this.#notify("error", this.#state.role === "observer" ? "Gözlemci olarak değişiklik yapamazsın." : "Bağlantı henüz hazır değil.");
      return false;
    }
    try {
      await action();
      return true;
    } catch (error) {
      console.error(error);
      this.#notify("error", isDenied(error) ? "Bu değişikliğe iznin yok." : "Değişiklik kaydedilemedi. Yeniden dene.");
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

  #boss(id) {
    return this.#fs.doc(this.#db, "hunters", this.#state.worldId, "bosses", id);
  }

  #find(id) {
    return this.#state.bosses.find((boss) => boss.id === id);
  }

  #set(patch) {
    this.#state = { ...this.#state, ...patch };
    for (const listener of this.#listeners) listener();
  }

  #notify(type, message) {
    for (const listener of this.#noticeListeners) listener({ type, message });
  }
}

const connectionError = (error) => {
  console.error(error);
  return new TrackerError("network", "Sunucuya ulaşılamadı. Bağlantını kontrol et.");
};

/** Firestore çevrimdışıyken yazma sözü hiç bitmez; kullanıcı bekleyen işlemlerde sonsuza dek beklemesin. */
function withTimeout(promise, ms = 12_000) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timeout")), ms); }),
  ]).finally(() => clearTimeout(timer));
}
