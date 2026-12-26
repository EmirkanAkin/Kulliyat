// Eklenen oyunun adını ve görsellerini Steam mağazasından bulur. Anahtar gerekmez; yalnız aranan oyun adı gönderilir.
const SEARCH = "https://store.steampowered.com/api/storesearch/?l=english&cc=US&term=";
const ITEMS = "https://api.steampowered.com/IStoreBrowseService/GetItems/v1?input_json=";
const ART = "https://shared.akamai.steamstatic.com/store_item_assets/";

const clean = (title) => String(title).replace(/[™®©]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);

async function json(request, url) {
  const response = await request(url);
  if (!response.ok) throw new Error(`Steam ${response.status}`);
  return response.json();
}

/**
 * Ada uyan oyunlar, geniş görseli ve kapağıyla. Tarayıcı Steam'e doğrudan soramadığı için web'de
 * sunucudaki `/api/games`, masaüstünde Electron, telefonda uygulamanın kendisi çağırır.
 */
export async function searchSteam(query, { request = fetch, limit = 6 } = {}) {
  const term = String(query ?? "").trim().slice(0, 80);
  if (term.length < 2) return [];
  const found = await json(request, SEARCH + encodeURIComponent(term));
  const ids = (found.items ?? []).filter((item) => item.type === "app").map((item) => item.id).slice(0, limit * 2);
  if (!ids.length) return [];
  const input = { ids: ids.map((appid) => ({ appid })), context: { language: "english", country_code: "US" }, data_request: { include_assets: true } };
  const details = await json(request, ITEMS + encodeURIComponent(JSON.stringify(input)));
  const items = new Map((details.response?.store_items ?? []).map((item) => [item.appid, item]));
  return ids.flatMap((id) => {
    const item = items.get(id);
    const assets = item?.assets;
    // type 0 oyundur; ek paket, film müziği ve demo listeye girmez.
    if (!item?.name || item.type !== 0 || !assets?.asset_url_format) return [];
    const url = (file) => (file ? (ART + assets.asset_url_format.replace("${FILENAME}", file)).slice(0, 500) : null);
    return [{ steam: id, title: clean(item.name), hero: url(assets.library_hero), cover: url(assets.library_capsule) }];
  }).slice(0, limit);
}
