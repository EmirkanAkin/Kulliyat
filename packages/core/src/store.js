import { bossId, resolveBoss } from "./catalog.js";
import { gameId, gameInfo, isKnownGame } from "./games.js";
import { convertLegacy } from "./legacy.js";
import { applyOp, diedEvent, isTraceable } from "./ops.js";
import { CODE_MINUTES, RECOVERY_LENGTH, cleanCode, createCode, isCompleteCode, normalizeRole } from "./pairing.js";
import { ownGames } from "./stats.js";

const KEYS = { own: "hunter_id", world: "paired_hunter_id", role: "paired_role", cache: "world_cache", outbox: "outbox" };
const RETRY_MS = 5000;
const HISTORY_LIMIT = 2000;
const CACHE_MS = 400;
const SLOW_MS = 8000;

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
 *
 * Web ve Electron'da Firestore kayıtları kendisi diske yazar. React Native'de yazamaz; orada `offline: true`
 * verilir: son liste ve henüz gönderilmemiş işlemler `storage` içinde tutulur, bağlantı gelince gönderilir.
 */
export class TrackerStore {
  #fs; #db; #signIn; #storage; #device; #random; #now;
  #state = { status: "loading", error: null, uid: null, ownId: null, worldId: null, role: "owner", offline: false, ...EMPTY_WORLD };
  #listeners = new Set();
  #noticeListeners = new Set();
  #unsubscribe = [];
  #retry = null;
  #run = 0;
  #lastEvent = 0;
  #offline;
  /** Sunucudaki liste geldi mi? Gelene kadar telefondaki liste gösterilir ve işlemler sırada bekler. */
  #live = false;
  #outbox = [];
  #opened = null;
  #saving = Promise.resolve();
  #cacheTimer = null;
  #slow = null;

  constructor({ fs, db, signIn, storage, device, random, offline = false, now = Date.now }) {
    this.#offline = offline;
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
    } catch (error) {
      if (run !== this.#run) return;
      console.error(error);
      this.#lost("Bağlantı kurulamadı. Yeniden deneniyor…");
    }
  };

  /** Bağlantı yok: telefonda liste varsa onunla devam edilir, yoksa hata gösterilir. */
  #lost(message) {
    this.#set(this.#hasCache ? { offline: true } : { status: "error", error: message });
    this.#retry = setTimeout(this.start, RETRY_MS);
  }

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
    let id = uid;
    const mine = await getDoc(this.#hunter(uid)).catch((error) => {
      if (isDenied(error)) return null;
      throw error;
    });
    if (!mine) {
      // Bu dünya kurtarma koduyla başka bir cihaza taşınmış; bu cihaz yeni ve boş bir dünyayla sürer.
      id = `${uid}-${this.#now()}`;
      this.#notify("info", "Kayıtların kurtarma koduyla başka bir cihaza taşınmış. Bu cihazda yeni bir liste açıldı.");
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

    const waiting = new Set(["hunter", "bosses"]);
    const first = {};
    const arrived = (name, patch, metadata) => {
      if (this.#live) return this.#set({ ...patch, offline: this.#offline && metadata?.fromCache === true });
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
        this.#leave("Bu dünyayla bağlantın sona ermiş. Dünyanın sahibinden yeni bir kod iste.");
      } else {
        this.#stopListening();
        this.#lost("Veriler alınamadı. Yeniden deneniyor…");
      }
    };

    this.#unsubscribe = [
      onSnapshot(this.#hunter(worldId), options, (snapshot) => {
        const data = snapshot.data() ?? {};
        arrived("hunter", {
          games: Object.entries(data.games ?? {})
            .map(([id, game]) => ({
              id, title: gameInfo(id, game.title).title, cover: game.cover ?? null, hero: game.hero ?? null,
              accent: game.accent ?? null, ground: game.ground ?? null, addedAt: game.addedAt ?? 0,
            }))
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
    this.#live = false;
    clearTimeout(this.#slow);
  }

  // — Bağlantısız çalışma —

  get #hasCache() {
    return this.#offline && this.#state.worldId !== null && this.#state.status === "ready";
  }

  /** Son açılıştaki liste ve gönderilmemiş işlemler: uygulama internet olmadan da dolu açılır. */
  async #openCache() {
    try {
      const [cache, outbox] = await Promise.all([this.#storage.get(KEYS.cache), this.#storage.get(KEYS.outbox)]);
      this.#outbox = JSON.parse(outbox ?? "[]");
      const saved = JSON.parse(cache ?? "null");
      if (!saved?.worldId) return;
      this.#set({ ...saved, bosses: this.#withQueued(saved.bosses, saved.worldId), status: "ready", error: null });
    } catch (error) {
      console.error(error); // Bozuk kayıt açılışı engellemez; liste sunucudan gelir.
    }
  }

  #queued = (worldId) => this.#outbox.filter((op) => op.world === worldId);

  #withQueued = (bosses, worldId) =>
    this.#queued(worldId).reduce((list, op) => (op.sent && !isTraceable(op) ? list : applyOp(list, op)), bosses);

  /** Sunucudaki liste geldi: bekleyen işlemler üzerine uygulanır ve gönderilir. */
  #goLive(world) {
    this.#live = true;
    clearTimeout(this.#slow);
    const { worldId, ownId } = this.#state;
    const bosses = this.#withQueued(world.bosses, worldId);
    let step = world.bosses;
    const waiting = this.#queued(worldId).filter((op) => {
      const next = op.sent && !isTraceable(op) ? step : applyOp(step, op);
      const needed = next !== step;
      step = next;
      return needed;
    });
    this.#outbox = [...waiting, ...this.#outbox.filter((op) => op.world !== worldId && op.world === ownId)];
    this.#saveOutbox();
    this.#set({ ...world, bosses, status: "ready", error: null, offline: false });
    let known = world.bosses;
    for (const op of waiting) {
      this.#send(op, known.find((boss) => boss.id === op.boss.id));
      known = applyOp(known, op);
    }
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
      const { status, uid, ownId, worldId, role, bosses, games, activeGame, tracked } = this.#state;
      if (status !== "ready") return;
      Promise.resolve(this.#storage.set(KEYS.cache, JSON.stringify({ uid, ownId, worldId, role, bosses, games, activeGame, tracked }))).catch(console.error);
    }, CACHE_MS);
  }

  // — Kurtarma —

  /** Kendi dünyanın kurtarma kodu. Cihaz değişince ya da uygulama silinince kayıtlar bu kodla geri gelir. */
  recoveryCode = async () => {
    const { getDoc, doc, writeBatch } = this.#fs;
    const { ownId } = this.#state;
    if (!ownId) throw new TrackerError("not_ready", "Bağlantı henüz hazır değil. Birazdan yeniden dene.");
    const secret = doc(this.#db, "hunters", ownId, "private", "recovery");
    try {
      const saved = await withTimeout(getDoc(secret));
      if (saved.exists()) return saved.data().code;
      const code = createCode(this.#random, RECOVERY_LENGTH);
      const batch = writeBatch(this.#db);
      batch.set(doc(this.#db, "recovery", code), { hunterId: ownId });
      batch.set(secret, { code });
      await withTimeout(batch.commit());
      return code;
    } catch (error) {
      throw connectionError(error);
    }
  };

  /** Koddaki dünyayı bu cihaza taşır. Bu cihazın şu anki listesi artık açılmaz; arayüz önce sorar. */
  recover = async (input) => {
    const { getDoc, setDoc, updateDoc, deleteDoc, doc } = this.#fs;
    const { uid, ownId } = this.#state;
    if (!uid) throw new TrackerError("not_ready", "Bağlantı henüz hazır değil. Birazdan yeniden dene.");
    const code = cleanCode(input, RECOVERY_LENGTH);
    if (code.length !== RECOVERY_LENGTH) throw new TrackerError("bad_code", `${RECOVERY_LENGTH} karakterli kurtarma kodunu gir.`);
    let hunterId;
    try {
      const found = await withTimeout(getDoc(doc(this.#db, "recovery", code)));
      if (!found.exists()) throw new TrackerError("not_found", "Bu kurtarma kodu bulunamadı.");
      ({ hunterId } = found.data());
      if (hunterId === ownId) throw new TrackerError("own_code", "Bu kod zaten bu cihazdaki kayıtlara ait.");
      const claim = doc(this.#db, "hunters", hunterId, "claims", uid);
      await withTimeout(setDoc(claim, { code }));
      await withTimeout(updateDoc(this.#hunter(hunterId), { owner: uid }));
      deleteDoc(claim).catch(console.error);
    } catch (error) {
      throw error instanceof TrackerError ? error : connectionError(error);
    }
    await this.#storage.set(KEYS.own, hunterId);
    this.#set({ ownId: hunterId });
    await this.#goHome();
  };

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
    const known = exact ? null : resolveBoss(typed, wantedGame ?? undefined, { prefer: ownGames(this.#state) });
    const name = known?.name ?? String(typed).trim().slice(0, 120);
    if (!name) throw new TrackerError("empty", "Boss adını yaz.");
    const target = wantedGame ?? known?.game ?? gameId("");
    const id = bossId(target, name);
    const gameTitle = isKnownGame(target) ? null : String(game || "Diğer").trim().slice(0, 80);
    const existing = this.#find(id);
    if (existing && (existing.added || existing.deaths > 0 || existing.slain)) {
      throw new TrackerError("duplicate", `${existing.name} zaten listende.`);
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

  slay = (boss) => {
    if (this.#find(boss.id)?.slain) return;
    this.#do("slay", boss);
    if (this.#live && this.#state.tracked === boss.id) this.track(null);
  };

  restore = (boss) => {
    if (this.#find(boss.id)?.slain) this.#do("restore", boss);
  };

  addSeconds = (boss, seconds) => {
    if (seconds > 0) this.#save(boss, { seconds: this.#fs.increment(Math.round(seconds)) });
  };

  /** Kaydı siler. Bilinen bosslar kütüphanede sıfırlanmış olarak kalır. */
  removeBoss = (id) => {
    if (this.#live && this.#state.tracked === id) this.track(null);
    return this.#do("remove", this.#find(id) ?? { id });
  };

  /** İşlemi listeye uygular ve gönderir; bağlantı yoksa sıraya koyar. Yazılırsa ya da sıradaysa `true` döner. */
  #do(type, { id, name, game, gameTitle = null }, at = this.#eventTime()) {
    if (!this.#allowed()) return Promise.resolve(false);
    const current = this.#find(id);
    // Geçmiş çok uzarsa belge sınırına dayanmasın: sayaçlar artmaya devam eder, yeni olay yazılmaz.
    const silent = (current?.history.length ?? 0) >= HISTORY_LIMIT && type !== "undo";
    const op = { type, boss: { id, name, game, gameTitle }, at, silent, world: this.#state.worldId };
    if (this.#offline) this.#outbox.push(op);
    const sending = this.#live ? this.#send(op, current) : Promise.resolve(true);
    this.#saveOutbox();
    // Peş peşe basılırsa ikinci basış güncel sayıyı görür; yoksa aynı ölüm iki kez geri alınır.
    this.#set({ bosses: applyOp(this.#state.bosses, op) });
    return sending;
  }

  #send(op, current) {
    const { increment, arrayUnion, arrayRemove, deleteDoc } = this.#fs;
    op.sent = true;
    const event = (kind) => (op.silent ? {} : { history: arrayUnion({ kind, at: op.at }) });
    const changes = {
      add: () => ({ added: true }),
      death: () => ({ deaths: increment(1), ...event("died") }),
      undo: () => {
        const last = current && diedEvent(current, op.at);
        return { deaths: increment(-1), ...(last && { history: arrayRemove(last) }) };
      },
      slay: () => ({ slain: true, slainAt: op.at, ...event("slain") }),
      restore: () => ({ slain: false, slainAt: null, added: true, ...event("restored") }),
    }[op.type]?.();
    // `null`: sunucuda henüz yok. Ekrandaki listede görünse de belge güncellenmez, oluşturulur.
    const writing = changes ? this.#save(op.boss, changes, current ?? null) : this.#write(() => deleteDoc(this.#boss(op.boss.id)));
    if (this.#offline) {
      writing.finally(() => {
        this.#outbox = this.#outbox.filter((item) => item !== op);
        this.#saveOutbox();
      });
    }
    return writing;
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
    if (!clean) throw new TrackerError("empty", "Oyun adını yaz.");
    const id = gameId(clean);
    if (this.#state.games.some((game) => game.id === id)) throw new TrackerError("duplicate", "Bu oyun zaten kütüphanende.");
    const { cover, hero, accent, ground } = typeof look === "string" ? { cover: look } : look ?? {};
    const image = (url) => {
      if (url && !/^https:\/\/\S+$/.test(url)) throw new TrackerError("bad_cover", "Görsel adresi https:// ile başlamalı.");
      return url?.slice(0, 500) || null;
    };
    const color = (value) => (/^#[0-9a-f]{6}$/i.test(value ?? "") ? value : null);
    this.#updateWorld({ [`games.${id}`]: {
      title: isKnownGame(id) ? null : clean, cover: image(cover), hero: image(hero), accent: color(accent), ground: color(ground), addedAt: this.#now(),
    } });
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

  #allowed() {
    if (this.canEdit) return true;
    this.#notify("error", this.#state.role === "observer" ? "Gözlemci olarak değişiklik yapamazsın." : "Bağlantı henüz hazır değil.");
    return false;
  }

  /** Yazma çevrimdışıyken bekler, bağlantı gelince gider. Reddedilirse kullanıcıya söylenir. */
  async #write(action) {
    if (!this.#allowed()) return false;
    if (!this.#live) {
      this.#notify("error", "Bu işlem için internet gerekiyor.");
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
    this.#saveCache();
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
