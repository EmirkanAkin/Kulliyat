import { searchSteam as search, type SteamGame } from "@kulliyat/core"
import { bridge } from "./electron"

/** Steam'e pencere değil Electron'un ana süreci sorar. */
const ask = (async (url: string) => {
  const body = await bridge()?.steam(url)
  return { ok: Boolean(body), status: body ? 200 : 502, json: async () => body }
}) as unknown as typeof fetch

export const searchSteam = (query: string): Promise<SteamGame[]> => search(query, { request: ask })
