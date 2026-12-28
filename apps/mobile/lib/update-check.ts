export type UpdateStatus = 'idle' | 'checking' | 'downloading' | 'current' | 'ready' | 'apk' | 'failed';

export type UpdateSource = {
  /** Kurulu uygulama artık yetmiyor, yeni APK gerekiyor. */
  needsApk: () => Promise<boolean>;
  hasUpdate: () => Promise<boolean>;
  download: () => Promise<unknown>;
};

const LIMITS = { ask: 12_000, download: 120_000 };

/** Android'de ağ isteklerinin süresi yoktur; yanıt gelmeyince sonsuza kadar bekler. Süre dolunca istek bırakılır. */
export function within<T>(ms: number, work: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const controller = new AbortController();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      controller.abort();
      reject(new Error('timeout'));
    }, ms);
    work(controller.signal).then(resolve, reject).finally(() => clearTimeout(timer));
  });
}

/** Aynı bilgiyi birkaç adresten birden ister, ilk geleni kullanır. */
export const firstJson = (urls: string[], ms = LIMITS.ask) =>
  Promise.any(urls.map((url) => within(ms, async (signal) => {
    const response = await fetch(url, { cache: 'no-store', signal });
    if (!response.ok) throw new Error(`${url} ${response.status}`);
    return response.json();
  })));

async function look({ needsApk, hasUpdate, download }: UpdateSource, limits: typeof LIMITS, onDownload: () => void): Promise<UpdateStatus> {
  const fetchNew = async () => {
    if (!(await within(limits.ask, hasUpdate))) return false;
    onDownload();
    await within(limits.download, download);
    return true;
  };
  const [apk, bundle] = await Promise.allSettled([within(limits.ask, needsApk), fetchNew()]);
  if (apk.status === 'fulfilled' && apk.value) return 'apk';
  if (bundle.status === 'fulfilled' && bundle.value) return 'ready';
  // "Güncelsin" demek için iki yere de ulaşılmış olmalı.
  return apk.status === 'fulfilled' && bundle.status === 'fulfilled' ? 'current' : 'failed';
}

const isFound = (status: UpdateStatus) => status === 'ready' || status === 'apk';

export function createUpdateChecker(source: UpdateSource, limits = LIMITS) {
  let status: UpdateStatus = 'idle';
  let running: Promise<UpdateStatus> | null = null;
  let downloading = false;
  let waiting = 0; // sonucu ekranda bekleyen elle bakışlar
  const listeners = new Set<() => void>();
  const set = (next: UpdateStatus) => {
    status = next;
    listeners.forEach((listener) => listener());
  };
  const begin = () => {
    running ??= look(source, limits, () => {
      downloading = true;
      if (status === 'checking') set('downloading');
    }).finally(() => {
      running = null;
      downloading = false;
    });
    return running;
  };
  return {
    getStatus: () => status,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Yeni sürüme bakar, varsa indirir. Kendiliğinden bakarken (`quiet`) bağlantı hatası gösterilmez. */
    check: async (quiet = false) => {
      const joined = running !== null;
      if (!quiet) {
        waiting++;
        if (!isFound(status)) set(downloading ? 'downloading' : 'checking');
      }
      let result = await begin();
      // Kendiliğinden başlayan bakış, telefon ağa bağlanırken takılmış olabilir; elle bakan bir kez daha denetir.
      if (!quiet && joined && result === 'failed') result = await begin();
      if (!quiet) waiting--;
      // İnmiş güncelleme, sonraki denetim başarısız olsa da kaybolmaz.
      if (isFound(status) && !isFound(result)) return;
      if (quiet && result === 'failed') return waiting ? undefined : set('idle');
      set(result);
    },
  };
}
