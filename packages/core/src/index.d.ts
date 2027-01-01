export type Role = "owner" | "editor" | "observer";
export type HistoryEvent = { kind: "died" | "slain" | "restored"; at?: number; label?: string };
export type BossRef = { id: string; name: string; game: string; gameTitle?: string | null };
export type Boss = BossRef & {
  deaths: number;
  slain: boolean;
  slainAt: number | null;
  seconds: number;
  added: boolean;
  note: string;
  history: HistoryEvent[];
  createdAt?: number;
};
/** Biten bir turdan kalan kayıt. */
export type PastBoss = Boss & { endedAt: number };
/** Hikâyede karşına çıkan, atlanabilen ya da ek paketle gelen. */
export type BossKind = "main" | "side" | "dlc";
/** Listede olmayan oyunun görünümü: geniş görsel, kapak, vurgu ve zemin rengi. */
export type GameLook = { cover?: string | null; hero?: string | null; accent?: string | null; ground?: string | null };
export type AddedGame = { id: string; title: string; addedAt: number } & Required<GameLook>;
export type Member = { uid: string; role: "editor" | "observer"; device: string; joinedAt: number };
export type TrackerState = {
  status: "loading" | "ready" | "error";
  error: string | null;
  uid: string | null;
  ownId: string | null;
  worldId: string | null;
  role: Role;
  /** Yalnız `offline: true` verilen uygulamada: sunucuya ulaşılamıyor, telefondaki liste gösteriliyor. */
  offline: boolean;
  /** Kendi listenin kurtarma kodu hiç alınmamış ve hatırlatma susturulmamış. */
  remindRecovery: boolean;
  /** Açık paylaşma ekranının geçerli kodu. */
  invite: Invite | null;
  bosses: Boss[];
  /** Biten turların kayıtları. */
  past: PastBoss[];
  games: AddedGame[];
  activeGame: string | null;
  tracked: string | null;
  members: Member[];
};
export type Notice = { type: "error" | "info"; message: string };

export type GameInfo = { id: string; title: string; fullTitle: string; studio: string; steam?: number };
export type LibraryBoss = Boss & { recorded: boolean };
/** Bir turun toplamları. `progress`: ana bossların kesilen yüzdesi. */
export type Tally = { groups: { kind: BossKind; total: number; slain: number }[]; slain: number; deaths: number; progress: number };
export type Run = Tally & { number: number; endedAt: number; bosses: LibraryBoss[] };
export type LibraryGame = GameInfo & GameLook & Tally & {
  custom: boolean;
  bosses: LibraryBoss[];
  /** Biten turlar, eskisi başta. */
  runs: Run[];
  /** Bütün turların toplamı. */
  allDeaths: number;
  allSlain: number;
};

export type Language = "tr" | "en";
export type Values = Record<string, string | number>;
export type Translate = (text: string, values?: Values) => string;
export const LANGUAGES: Record<Language, string>;
export function translator(language: Language): Translate;
export function getLanguage(): Language;
export function setLanguage(language: Language): void;
export function onLanguage(listener: () => void): () => void;
/** Metni seçili dilde verir. Ekran bileşenleri bunun yerine `useT` kullanır. */
export const t: Translate;
export function pickLanguage(saved: string | null | undefined, options?: { returning?: boolean; device?: string | null }): Language;
export function formatDate(at: number, style?: "day" | "date" | "moment"): string;
export function formatTime(at: number): string;

/** Geçmişin bir günü. `at`: günün başlangıcı, anı bilinmeyen kayıtlarda 0. `range`: ilk ve son saati. */
export type HistoryDay = { at: number; title: string; range: string; deaths: number; events: { kind: HistoryEvent["kind"]; text: string; time: string }[] };
/** Bossun bütün geçmişi günlere bölünmüş, en yeni başta. */
export function historyDays(boss: Pick<Boss, "history">): HistoryDay[];

export const GAMES: GameInfo[];
export const OTHER_GAME: string;
export function gameId(value: unknown): string;
export function isKnownGame(id: string): boolean;
export function gameInfo(id: string, customTitle?: string | null): GameInfo;
export function searchGames(query: string): GameInfo[];

export function bossId(game: string, name: string): string;
export function bossesOf(game: string): string[];
export function searchBosses(query: string, options?: { game?: string; prefer?: string[]; limit?: number }): { name: string; game: string }[];
export function resolveBoss(query: string, game?: string, options?: { prefer?: string[] }): { name: string; game: string } | null;
export function isCatalogBoss(game: string, name: string): boolean;
export function kindOf(boss: Pick<Boss, "id" | "game">): BossKind;

export type Palette = { ground: string; panel: string; line: string; text: string; muted: string; accent: string; onAccent: string; raised: string; edge: string };
export const ACCENTS: string[];
export const SAMPLE: { width: number; height: number };
export function gamePalette(game: { id: string; title?: string; accent?: string | null; ground?: string | null }): Palette;
export function paletteFromPixels(pixels: ArrayLike<number>): Palette;
export function accentFor(title: string): string;
export function contrast(a: string, b: string): number;
export function gameArt(game: { id: string; cover?: string | null; hero?: string | null }): { hero: string | null; cover: string | null; focus: number };
export function heroPosition(focus: number, crop: "wide" | "square" | "tall"): number;
export function initials(title: string): string;

/** Deneme sunucusunun adresi; ayar boşsa `null`, anlaşılmazsa hata. */
export function emulatorHost(value: string | undefined): string | null;
export function createEraser(options: { projectId: string; emulator?: string | null; token: () => Promise<string> }): () => Promise<(path: string) => void>;

export type SteamGame = { steam: number; title: string; hero: string | null; cover: string | null };
export function searchSteam(query: string, options?: { request?: typeof fetch; limit?: number }): Promise<SteamGame[]>;

export type Invite = { code: string; role: "editor" | "observer" };
export const CODE_LENGTH: number;
export const RECOVERY_LENGTH: number;
export function createCode(random?: (length: number) => Uint8Array, length?: number): string;
export function cleanCode(input: string, length?: number): string;
export function formatRecovery(code: string): string;
export function isCompleteCode(code: string): boolean;
export function normalizeRole(role: unknown): Role;

export function isActive(boss: Boss, tracked: string | null): boolean;
export function splitBosses(bosses: LibraryBoss[], tracked: string | null): { met: LibraryBoss[]; waiting: LibraryBoss[]; first: LibraryBoss | null };
export function summary(bosses: Boss[]): { total: number; slain: number; deaths: number; seconds: number };
export function needsRecovery(state: TrackerState): boolean;
export function ownGames(state: Pick<TrackerState, "activeGame" | "tracked" | "bosses" | "games">): string[];
export function buildLibrary(games: AddedGame[], bosses: Boss[], past?: PastBoss[]): LibraryGame[];
export function byKind<T extends Pick<Boss, "id" | "game">>(bosses: T[]): { kind: BossKind; bosses: T[] }[];
export const KIND_TITLES: Record<BossKind, string>;
export function kindNote(boss: Pick<Boss, "id" | "game">): string;
/** İlerleme çubukları; `label` ekranda `t` ile yazılır. İlki hikâyenin çubuğudur. */
export type ProgressBar = { kind: BossKind; slain: number; total: number; label: string };
export function progressBars(tally: Pick<Tally, "groups">): ProgressBar[];
/** Çubuğa yer olmayan satırda hikâyenin ilerlemesi: "Ana boss 3 / 11". */
export function progressText(tally: Pick<Tally, "groups">): string;
export type Totals = { records: LibraryBoss[]; played: LibraryGame[]; deaths: number; seconds: number; kills: number; flawless: number };
/** İstatistik sayfasının toplamları, biten turlarla. */
export function totals(library: LibraryGame[]): Totals;
/** En çok öldüren bosslar; `run` yalnız baştan oynanan oyunda tur numarasıdır. */
export function hardestBosses(library: LibraryGame[], limit: number): { boss: LibraryBoss; game: LibraryGame; run: number | null }[];
export function deathsTitle(totals: Pick<Totals, "played" | "deaths">, t: Translate): string;

/** Kullanıcının açtığı oyun ve boss. `tracked`: seçim yapıldığında takip edilen boss. */
export type Choice = { game: string | null; boss: string | null; tracked: string | null };
export const NO_CHOICE: Choice;
/** Başka yerde yeni bir boss takibe alınırsa seçim ona geçer; takip biterse yerinde kalır. */
export function followTracked(choice: Choice, state: Pick<TrackerState, "status" | "tracked" | "bosses">): Choice;
export type View = { game: LibraryGame | null; boss: LibraryBoss | null; met: LibraryBoss[]; waiting: LibraryBoss[]; next: LibraryBoss | null };
export function currentView(state: Pick<TrackerState, "tracked" | "activeGame" | "bosses" | "games"> & { library: LibraryGame[] }, choice: Choice): View;
export function formatDuration(seconds: number): string;

/** Son oturum: aralarında üç saatten uzun boşluk olmayan son ölümler ve kesmeler. */
export type Session = { start: number; end: number; deaths: number; slain: number; bosses: { id: string; name: string; game: string; deaths: number; slain: boolean }[] };
/** Bütün oturumlar, en yenisi başta. */
export function sessions(bosses: Boss[]): Session[];
export function lastSession(bosses: Boss[]): Session | null;
/** Oturumu tek satırda anlatan boss ve ondan başka kaç boss olduğu. */
export function sessionLead(session: Session): { boss: Session["bosses"][number]; others: number };
export function sessionTime(session: Pick<Session, "start" | "end">): string;

export const NOTE_LIMIT: number;
export type Backup = { savedAt: number | null; games: (Required<GameLook> & { id: string; title: string | null; addedAt: number })[]; bosses: (Boss & { createdAt: number })[]; past: PastBoss[] };
/** Yedek dosyasını okur ve denetler; Külliyat yedeği değilse hata fırlatır. */
export function readBackup(content: string): Backup;

/** Yayındaki sitenin adresi. */
export const SITE: string;
export const STREAM_LENGTH: number;
/** OBS'e yapıştırılan adres. `plain`: zeminsiz görünüm. */
export function streamUrl(key: string, options?: { plain?: boolean; site?: string; language?: Language }): string;
export function readStreamHash(hash: string): { key: string | null; plain: boolean; language: Language };
export type StreamWorld = { bosses: Boss[]; games: AddedGame[]; tracked: string | null };
export function bossOnStream(world: Pick<StreamWorld, "bosses" | "tracked">, before: (Pick<StreamWorld, "bosses" | "tracked"> & { shown: string | null }) | null): string | null;
export function watchStream(options: { fs: object; db: object; uid: string; key: string; onChange: (world: StreamWorld) => void; onGone: () => void; onLost: () => void }): Promise<() => void>;

export function fold(value: unknown): string;
export function slug(value: unknown): string;
export function splitName(name: string): { title: string; epithet: string };
/** Boss dışındaki ölümlerin sayacı; her oyunun listesinde bir tane vardır, ilerlemeye girmez. */
export const ROAD: string;
export function roadId(game: string): string;
export function isRoad(boss: Pick<Boss, "name"> | null | undefined): boolean;
/** Ekranda görünecek ad ve unvan; "Yolda" çevrilir. */
export function titleOf(boss: Pick<Boss, "name">): { title: string; epithet: string };
export function convertLegacy(data: object, now: number): {
  bosses: (Boss & { createdAt: number })[];
  games: Record<string, { title: string | null; cover: string | null; addedAt: number }>;
  activeGame: string | null;
  tracked: string | null;
};

/** Bir listede durabilecek en çok boss. */
export const BOSS_LIMIT: number;
/** Elle yazılabilecek en büyük ölüm sayısı. */
export const DEATH_LIMIT: number;

export class TrackerError extends Error {
  constructor(code: string, message: string);
  code: string;
}

export type TrackerOptions = {
  /** "firebase/firestore" modülü */
  fs: object;
  db: object;
  /** Anonim oturumu açar ve kullanıcı kimliğini döndürür. */
  signIn: () => Promise<string>;
  /** Oturumu sunucudan siler; `deleteEverything` için gerekir. */
  signOut?: () => Promise<void>;
  storage: {
    get(key: string): string | null | Promise<string | null>;
    set(key: string, value: string): void | Promise<void>;
    remove(key: string): void | Promise<void>;
  };
  device: "web" | "desktop" | "mobile";
  random?: (length: number) => Uint8Array;
  /** Firestore kendisi diske yazamıyorsa (React Native) liste ve bekleyen işlemler `storage` içinde tutulur. */
  offline?: boolean;
  /** Bağlantının geldiğini haber vermeyen ortamda (React Native): sunucuya ulaşılıyor mu, ulaşılınca nasıl yeniden bağlanılır? */
  network?: { reachable: () => Promise<boolean>; reset: () => Promise<void> };
  /** Sayfa kapanırken belge silen işlevi hazırlar (bkz. `createEraser`). */
  eraser?: () => Promise<(path: string) => void>;
  now?: () => number;
};

export class TrackerStore {
  constructor(options: TrackerOptions);
  getState: () => TrackerState;
  subscribe: (listener: () => void) => () => void;
  onNotice: (listener: (notice: Notice) => void) => () => void;
  get canEdit(): boolean;
  get isOwnWorld(): boolean;
  start: () => Promise<void>;
  stop: () => void;
  syncWorld: () => Promise<void>;
  /** Paylaşma ekranını açar; kod `state.invite` içindedir ve ekran açık kaldıkça geçerli tutulur. */
  openInvite: (role: Invite["role"]) => Promise<void>;
  /** Ekran kapanınca kodu siler, bağlananlar kalır. Sayfanın kendisi kapanıyorsa `leaving` verilir. */
  closeInvite: (options?: { leaving?: boolean }) => void;
  connect: (code: string) => Promise<{ role: Role }>;
  disconnect: () => Promise<void>;
  recoveryCode: (options?: { renew?: boolean }) => Promise<string>;
  recover: (code: string) => Promise<void>;
  /** Yayın ekranının anahtarı; `renew` eski adresi kapatıp yenisini verir. */
  streamKey: (options?: { renew?: boolean }) => Promise<string>;
  /** Listenin dosyaya yazılacak hâli. */
  backup: () => object;
  /** Yedekteki kayıtları listeye yazar; yedekte olmayanlara dokunmaz. */
  restoreBackup: (backup: Backup) => Promise<void>;
  /** Kurtarma kodu hatırlatmasını bir hafta susturur. */
  remindLater: () => void;
  /** Sunucudaki ve cihazdaki her şeyi siler. Sonra sayfa yenilenir ya da `start` çağrılır. */
  deleteEverything: () => Promise<void>;
  removeMember: (uid: string) => Promise<boolean>;
  addBoss: (name: string, game?: string | null, options?: { exact?: boolean }) => BossRef;
  addDeath: (boss: BossRef) => void;
  undoDeath: (boss: BossRef) => void;
  /** Ölüm sayısını elle yazar; fark olarak gönderilir. */
  setDeaths: (boss: BossRef, deaths: number) => void;
  slay: (boss: BossRef) => void;
  restore: (boss: BossRef) => void;
  /** Bossun notunu yazar; boş metin notu siler. */
  setNote: (boss: BossRef, text: string) => void;
  addSeconds: (boss: BossRef, seconds: number) => void;
  removeBoss: (id: string) => Promise<boolean>;
  addGame: (title: string, look?: GameLook | string | null) => string;
  /** Oyunu baştan başlatır; o ana kadarki kayıtlar biten tur olarak durur. Sayılmış bir şey yoksa `false`. */
  startRun: (id: string) => Promise<boolean>;
  removeGame: (id: string) => Promise<boolean>;
  setActiveGame: (id: string | null) => Promise<boolean>;
  track: (boss: BossRef | null) => Promise<boolean>;
}
