import { readFile } from "node:fs/promises";
import { after, before, beforeEach, test } from "node:test";
import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc, setLogLevel, updateDoc, writeBatch } from "firebase/firestore";

let env;
const as = (uid) => (uid ? env.authenticatedContext(uid) : env.unauthenticatedContext()).firestore();
const world = { version: 2, games: {}, activeGame: null, tracked: null, createdAt: 1 };
const record = { name: "Owl", game: "sekiro", gameTitle: null, deaths: 1, slain: false, slainAt: null, seconds: 0, added: true, history: [], createdAt: 1 };
const invite = (extra) => ({ hunterId: "sahip", owner: "sahip", role: "editor", createdAt: serverTimestamp(), ...extra });
const member = (extra) => ({ role: "editor", code: "ABCDEF", device: "web", joinedAt: 1, ...extra });

before(async () => {
  setLogLevel("silent");
  env = await initializeTestEnvironment({ projectId: "demo-kulliyat", firestore: { rules: await readFile("firebase/firestore.rules", "utf8"), host: "127.0.0.1", port: 8080 } });
});
beforeEach(async () => {
  await env.clearFirestore();
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "hunters/sahip"), { ...world, owner: "sahip" });
    await setDoc(doc(db, "hunters/sahip/bosses/sekiro__owl"), record);
    await setDoc(doc(db, "hunters/sahip/members/yoldas"), member());
    await setDoc(doc(db, "hunters/sahip/members/gozcu"), member({ role: "observer", code: "GGGGGG" }));
    await setDoc(doc(db, "hunters/HUNTER-ESKI"), { bosslar: [] });
    await setDoc(doc(db, "pairing_sessions/ABCDEF"), invite({ createdAt: new Date() }));
    await setDoc(doc(db, "pairing_sessions/GGGGGG"), invite({ role: "observer", createdAt: new Date() }));
    await setDoc(doc(db, "pairing_sessions/EEEEEE"), invite({ createdAt: new Date(Date.now() - 16 * 60_000) }));
    await setDoc(doc(db, "pairing_sessions/7392"), { hunterId: "sahip", role: "editor" });
  });
});
after(() => env.cleanup());

test("dünyayı yalnız sahibi ve bağlı cihazlar okur; kimse listeleyemez", async () => {
  for (const uid of ["sahip", "yoldas", "gozcu"]) {
    await assertSucceeds(getDoc(doc(as(uid), "hunters/sahip")));
    await assertSucceeds(getDocs(collection(as(uid), "hunters/sahip/bosses")));
  }
  for (const uid of ["yabanci", null]) {
    await assertFails(getDoc(doc(as(uid), "hunters/sahip")));
    await assertFails(getDocs(collection(as(uid), "hunters/sahip/bosses")));
  }
  await assertFails(getDocs(collection(as("sahip"), "hunters")));
  await assertFails(getDocs(collection(as("sahip"), "pairing_sessions")));
});

test("gözlemci ve yabancı yazamaz; yoldaş sahipliği değiştiremez", async () => {
  for (const uid of ["gozcu", "yabanci"]) {
    await assertFails(updateDoc(doc(as(uid), "hunters/sahip/bosses/sekiro__owl"), { deaths: 9 }));
    await assertFails(deleteDoc(doc(as(uid), "hunters/sahip/bosses/sekiro__owl")));
    await assertFails(updateDoc(doc(as(uid), "hunters/sahip"), { tracked: null, activeGame: "x" }));
  }
  await assertSucceeds(updateDoc(doc(as("yoldas"), "hunters/sahip/bosses/sekiro__owl"), { deaths: 2 }));
  await assertSucceeds(updateDoc(doc(as("yoldas"), "hunters/sahip"), { activeGame: "sekiro" }));
  await assertFails(updateDoc(doc(as("yoldas"), "hunters/sahip"), { owner: "yoldas" }));
  for (const uid of ["yoldas", "gozcu", "yabanci"]) await assertFails(deleteDoc(doc(as(uid), "hunters/sahip")));
  await assertFails(deleteDoc(doc(as("yabanci"), "hunters/HUNTER-ESKI")));
  await assertSucceeds(deleteDoc(doc(as("sahip"), "hunters/sahip")));
});

test("geçersiz boss kaydı reddedilir", async () => {
  const target = doc(as("sahip"), "hunters/sahip/bosses/sekiro__owl");
  for (const bad of [{ deaths: -1 }, { deaths: "5" }, { name: "" }, { name: "x".repeat(121) }, { fazla: 1 }, { history: "x" }, { note: 5 }, { note: "x".repeat(1001) }]) await assertFails(updateDoc(target, bad));
  await assertSucceeds(updateDoc(target, { note: "ateşe zayıf" }));
  await assertSucceeds(updateDoc(doc(as("yoldas"), "hunters/sahip/bosses/sekiro__owl"), { deaths: 3 }));
});

test("biten tur: sahip ve yoldaş yazar, gözcü okur; belge adı turun bittiği anla uyuşmalı", async () => {
  const past = (uid, id = "sekiro__owl~50") => doc(as(uid), `hunters/sahip/past/${id}`);
  const ended = { ...record, endedAt: 50 };
  for (const uid of ["gozcu", "yabanci"]) await assertFails(setDoc(past(uid), ended));
  for (const bad of [record, { ...ended, endedAt: 51 }, { ...ended, endedAt: "50" }, { ...ended, deaths: -1 }, { ...ended, fazla: 1 }]) await assertFails(setDoc(past("sahip"), bad));
  await assertFails(setDoc(past("sahip", "sekiro__owl"), ended));
  await assertSucceeds(setDoc(past("yoldas"), ended));
  await assertSucceeds(getDocs(collection(as("gozcu"), "hunters/sahip/past")));
  await assertFails(getDocs(collection(as("yabanci"), "hunters/sahip/past")));
  await assertFails(setDoc(doc(as("sahip"), "hunters/sahip/bosses/sekiro__owl"), ended));
  await assertFails(deleteDoc(past("gozcu")));
  await assertSucceeds(deleteDoc(past("sahip")));
});

test("üyelik yalnız geçerli kodla ve kodun rolüyle açılır", async () => {
  const path = (uid) => doc(as(uid), `hunters/sahip/members/${uid}`);
  await assertFails(setDoc(path("yeni"), member({ code: "ZZZZZZ" })));
  await assertFails(setDoc(path("yeni"), member({ code: "EEEEEE" })));
  await assertFails(setDoc(path("yeni"), member({ code: "7392" })));
  await assertFails(setDoc(path("yeni"), member({ code: "GGGGGG", role: "editor" })));
  await assertFails(setDoc(path("yeni"), member({ role: "owner" })));
  await assertFails(setDoc(doc(as("yeni"), "hunters/sahip/members/baskasi"), member()));
  await assertFails(updateDoc(path("gozcu"), { role: "editor" }));
  await assertSucceeds(setDoc(path("yeni"), member()));
  await assertFails(getDocs(collection(as("yoldas"), "hunters/sahip/members")));
  await assertSucceeds(getDocs(collection(as("sahip"), "hunters/sahip/members")));
  await assertFails(deleteDoc(doc(as("yoldas"), "hunters/sahip/members/gozcu")));
  await assertSucceeds(deleteDoc(doc(as("sahip"), "hunters/sahip/members/gozcu")));
  await assertSucceeds(deleteDoc(path("yoldas")));
});

test("davet kodunu yalnız dünyanın sahibi üretir; geçerli kodun üzerine yazılamaz", async () => {
  await assertSucceeds(setDoc(doc(as("sahip"), "pairing_sessions/HHHHHH"), invite()));
  await assertFails(setDoc(doc(as("sahip"), "pairing_sessions/ABCDEF"), invite({ role: "observer" })));
  await assertSucceeds(setDoc(doc(as("sahip"), "pairing_sessions/EEEEEE"), invite()));
  await assertFails(setDoc(doc(as("yabanci"), "pairing_sessions/JJJJJJ"), invite({ owner: "yabanci" })));
  await assertFails(setDoc(doc(as("sahip"), "pairing_sessions/1234"), invite()));
  await assertFails(setDoc(doc(as("sahip"), "pairing_sessions/KKKKKK"), invite({ role: "owner" })));
  await assertFails(setDoc(doc(as("sahip"), "pairing_sessions/KKKKKK"), invite({ createdAt: new Date(Date.now() + 9e8) })));
  await assertFails(getDoc(doc(as("yabanci"), "pairing_sessions/7392")));
});

test("sahipsiz eski dünya bir kez sahiplenilir, içeriği sahiplenmeden değişmez", async () => {
  await assertFails(getDoc(doc(as(null), "hunters/HUNTER-ESKI")));
  await assertSucceeds(getDoc(doc(as("a"), "hunters/HUNTER-ESKI")));
  await assertFails(updateDoc(doc(as("a"), "hunters/HUNTER-ESKI"), { bosslar: [1] }));
  await assertFails(updateDoc(doc(as("a"), "hunters/HUNTER-ESKI"), { owner: "b" }));
  await assertSucceeds(updateDoc(doc(as("a"), "hunters/HUNTER-ESKI"), { owner: "a" }));
  await assertFails(updateDoc(doc(as("b"), "hunters/HUNTER-ESKI"), { owner: "b" }));
  await assertFails(setDoc(doc(as("a"), "hunters/HUNTER-YENI"), { ...world, owner: "a" }));
});

test("kurtarma kodu: yalnız sahip üretir, yalnız kodu bilen dünyayı alır", async () => {
  const code = "ABCDEFGHJKMNPQRS";
  const make = (uid, id = code) => {
    const db = as(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, `recovery/${id}`), { hunterId: "sahip" });
    batch.set(doc(db, "hunters/sahip/private/recovery"), { code: id });
    return batch.commit();
  };
  await assertFails(make("yabanci"));
  await assertFails(make("yoldas"));
  await assertFails(make("sahip", "ABCDEF"));
  await assertSucceeds(make("sahip"));
  await assertFails(make("sahip", "BBBBBBBBBBBBBBBB"));
  for (const uid of ["yoldas", "gozcu", "yabanci"]) await assertFails(getDoc(doc(as(uid), "hunters/sahip/private/recovery")));
  await assertFails(getDocs(collection(as("yabanci"), "recovery")));

  const take = (uid) => updateDoc(doc(as(uid), "hunters/sahip"), { owner: uid });
  await assertFails(take("yabanci"));
  await assertFails(take("yoldas"));
  await assertFails(setDoc(doc(as("yabanci"), "hunters/sahip/claims/yabanci"), { code: "CCCCCCCCCCCCCCCC" }));
  await assertFails(setDoc(doc(as("yabanci"), "hunters/sahip/claims/yeni"), { code }));
  await assertSucceeds(setDoc(doc(as("yeni"), "hunters/sahip/claims/yeni"), { code }));
  await assertFails(updateDoc(doc(as("yeni"), "hunters/sahip"), { owner: "yabanci" }));
  await assertFails(updateDoc(doc(as("yeni"), "hunters/sahip"), { owner: "yeni", activeGame: "sekiro" }));
  await assertSucceeds(take("yeni"));
  await assertFails(getDoc(doc(as("sahip"), "hunters/sahip")));
  await assertFails(take("sahip"));

  // Dünyası taşınan cihaz kendi kimliğiyle başlayan yeni bir dünya açabilir, başkasınınkini açamaz.
  await assertSucceeds(setDoc(doc(as("sahip"), "hunters/sahip-1700000000000"), { ...world, owner: "sahip" }));
  await assertFails(setDoc(doc(as("sahip"), "hunters/yeni-1700000000000"), { ...world, owner: "sahip" }));
});

test("kurtarma kodunu yalnız listenin sahibi siler", async () => {
  await env.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "recovery/KKKKKKKKKKKKKKKK"), { hunterId: "sahip" });
    await setDoc(doc(db, "hunters/sahip/private/recovery"), { code: "KKKKKKKKKKKKKKKK" });
  });
  for (const uid of ["yoldas", "yabanci", null]) {
    await assertFails(deleteDoc(doc(as(uid), "recovery/KKKKKKKKKKKKKKKK")));
    await assertFails(deleteDoc(doc(as(uid), "hunters/sahip/private/recovery")));
  }
  const db = as("sahip");
  const batch = writeBatch(db);
  for (const path of ["recovery/KKKKKKKKKKKKKKKK", "hunters/sahip/private/recovery", "hunters/sahip"]) batch.delete(doc(db, path));
  await assertSucceeds(batch.commit());
});

test("yayın anahtarı: yalnız sahip üretir, anahtarı bilen yalnız okur, anahtar silinince okuyamaz", async () => {
  const code = "ABCDEFGHJKMNPQRS";
  const make = (uid) => {
    const db = as(uid);
    const batch = writeBatch(db);
    batch.set(doc(db, `streams/${code}`), { hunterId: "sahip" });
    batch.set(doc(db, "hunters/sahip/private/stream"), { code });
    return batch.commit();
  };
  await assertFails(make("yabanci"));
  await assertFails(make("yoldas"));
  await assertSucceeds(make("sahip"));
  for (const uid of ["yoldas", "yabanci"]) await assertFails(getDoc(doc(as(uid), "hunters/sahip/private/stream")));
  await assertFails(getDocs(collection(as("yabanci"), "streams")));

  const watcher = (uid, id = uid) => doc(as(uid), `hunters/sahip/watchers/${id}`);
  await assertFails(setDoc(watcher("obs"), { code: "CCCCCCCCCCCCCCCC" }));
  await assertFails(setDoc(watcher("obs", "baskasi"), { code }));
  await assertFails(setDoc(watcher("obs"), { code, role: "editor" }));
  await assertFails(getDocs(collection(as("obs"), "hunters/sahip/bosses")));
  await assertSucceeds(setDoc(watcher("obs"), { code }));
  await assertSucceeds(getDoc(doc(as("obs"), "hunters/sahip")));
  await assertSucceeds(getDocs(collection(as("obs"), "hunters/sahip/bosses")));
  await assertFails(updateDoc(doc(as("obs"), "hunters/sahip/bosses/sekiro__owl"), { deaths: 9 }));
  await assertFails(updateDoc(doc(as("obs"), "hunters/sahip"), { tracked: null, activeGame: "x" }));
  await assertFails(getDocs(collection(as("obs"), "hunters/sahip/members")));
  await assertFails(getDocs(collection(as("obs"), "hunters/sahip/past")));
  await assertFails(getDocs(collection(as("obs"), "hunters/sahip/watchers")));
  await assertSucceeds(getDocs(collection(as("sahip"), "hunters/sahip/watchers")));

  await assertFails(deleteDoc(doc(as("obs"), `streams/${code}`)));
  await assertSucceeds(deleteDoc(doc(as("sahip"), `streams/${code}`)));
  await assertFails(getDoc(doc(as("obs"), "hunters/sahip")));
  await assertFails(getDocs(collection(as("obs"), "hunters/sahip/bosses")));
});
