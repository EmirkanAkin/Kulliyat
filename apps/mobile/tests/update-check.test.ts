import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createUpdateChecker, type UpdateSource } from '../lib/update-check.ts';

const fail = async () => {
  throw new Error('bağlantı yok');
};
function setup(extra: Partial<UpdateSource> = {}) {
  let downloads = 0;
  const source: UpdateSource = { needsApk: async () => false, hasUpdate: async () => false, download: async () => void downloads++, ...extra };
  const checker = createUpdateChecker(source);
  return { checker, source, downloads: () => downloads, run: async (quiet?: boolean) => (await checker.check(quiet), checker.getStatus()) };
}

test('güncelse söyler, yenisi varsa indirir, APK gerekirse onu öne alır', async () => {
  assert.equal(await setup().run(), 'current');
  const fresh = setup({ hasUpdate: async () => true });
  assert.equal(await fresh.run(), 'ready');
  assert.equal(fresh.downloads(), 1);
  assert.equal(await setup({ hasUpdate: async () => true, needsApk: async () => true }).run(), 'apk');
});

test('iki yerden birine ulaşılamazsa güncel denmez; kendiliğinden bakarken hata gösterilmez', async () => {
  for (const extra of [{ needsApk: fail }, { hasUpdate: fail }, { hasUpdate: async () => true, download: fail }]) {
    assert.equal(await setup(extra).run(), 'failed');
    assert.equal(await setup(extra).run(true), 'idle');
  }
  assert.equal(await setup({ needsApk: fail, hasUpdate: async () => true }).run(), 'ready');
});

test('inmiş güncelleme sonraki başarısız denetimde kaybolmaz', async () => {
  const { source, run } = setup({ hasUpdate: async () => true });
  await run();
  source.hasUpdate = fail;
  assert.equal(await run(), 'ready');
});

test('aynı anda iki kez bakılsa da bir kez indirilir; elle bakan sonucu görür', async () => {
  const { checker, downloads } = setup({ hasUpdate: async () => true });
  await Promise.all([checker.check(true), checker.check()]);
  assert.equal(downloads(), 1);
  const broken = setup({ hasUpdate: fail }).checker;
  await Promise.all([broken.check(true), broken.check()]);
  assert.equal(broken.getStatus(), 'failed');
});
