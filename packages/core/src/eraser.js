/**
 * Sayfa kapanırken belge silmek için. Firestore'un bağlantısı sayfayla birlikte kesilir; tarayıcı `keepalive` isteğini
 * ise sayfa kapandıktan sonra da tamamlar. Oturum anahtarı önceden alınır, kapanırken beklemeye zaman yoktur.
 */
export const createEraser = ({ projectId, emulator = null, token }) => async () => {
  const server = emulator ? `http://${emulator}:8080` : "https://firestore.googleapis.com";
  const headers = { Authorization: `Bearer ${await token()}` };
  return (path) => void fetch(`${server}/v1/projects/${projectId}/databases/(default)/documents/${path}`, { method: "DELETE", keepalive: true, headers }).catch(() => {});
};
