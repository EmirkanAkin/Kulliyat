/** Telefonda ana ekrana eklenen site bu adla ve simgeyle durur, tarayıcı çubuğu olmadan açılır. Dili cihazınkine uyar. */
export default function manifest() {
  return {
    id: "/liste", start_url: "/liste", scope: "/", name: "Külliyat", display: "standalone", background_color: "#081619", theme_color: "#081619",
    icons: [{ src: "/icon-192.png", sizes: "192x192" }, { src: "/icon-512.png", sizes: "512x512" }, { src: "/icon-512.png", sizes: "512x512", purpose: "maskable" }],
  };
}
