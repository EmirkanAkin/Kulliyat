export type UpdateStatus = 'idle' | 'checking' | 'current' | 'ready' | 'apk' | 'failed';

export type UpdateSource = {
  /** Kurulu uygulama artık yetmiyor, yeni APK gerekiyor. */
  needsApk: () => Promise<boolean>;
  hasUpdate: () => Promise<boolean>;
  download: () => Promise<unknown>;
};

async function look({ needsApk, hasUpdate, download }: UpdateSource): Promise<UpdateStatus> {
  const fetchNew = async () => {
    if (!(await hasUpdate())) return false;
    await download();
    return true;
  };
  const [apk, bundle] = await Promise.allSettled([needsApk(), fetchNew()]);
  if (apk.status === 'fulfilled' && apk.value) return 'apk';
  if (bundle.status === 'fulfilled' && bundle.value) return 'ready';
  // "Güncelsin" demek için iki yere de ulaşılmış olmalı.
  return apk.status === 'fulfilled' && bundle.status === 'fulfilled' ? 'current' : 'failed';
}

const isFound = (status: UpdateStatus) => status === 'ready' || status === 'apk';

export function createUpdateChecker(source: UpdateSource) {
  let status: UpdateStatus = 'idle';
  let running: Promise<UpdateStatus> | null = null;
  const listeners = new Set<() => void>();
  const set = (next: UpdateStatus) => {
    status = next;
    listeners.forEach((listener) => listener());
  };
  return {
    getStatus: () => status,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    /** Yeni sürüme bakar, varsa indirir. Kendiliğinden bakarken (`quiet`) bağlantı hatası gösterilmez. */
    check: async (quiet = false) => {
      if (!quiet && !isFound(status)) set('checking');
      running ??= look(source).finally(() => {
        running = null;
      });
      const result = await running;
      // İnmiş güncelleme, sonraki denetim başarısız olsa da kaybolmaz.
      if (isFound(status) && !isFound(result)) return;
      set(result === 'failed' && quiet && status !== 'checking' ? 'idle' : result);
    },
  };
}
