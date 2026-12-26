import { searchSteam } from "@kulliyat/core";

const DAY = 86_400;

/** Tarayıcı Steam'e doğrudan soramaz; arama buradan geçer ve bir gün saklanır. */
export async function GET(request) {
  const query = (new URL(request.url).searchParams.get("q") ?? "").trim().toLowerCase();
  if (query.length < 2 || query.length > 80) return Response.json([], { status: 400 });
  try {
    const games = await searchSteam(query, { request: (url) => fetch(url, { next: { revalidate: DAY }, signal: AbortSignal.timeout(6000) }) });
    return Response.json(games, { headers: { "Cache-Control": `public, s-maxage=${DAY}, stale-while-revalidate=${7 * DAY}` } });
  } catch (error) {
    console.error("Steam araması yapılamadı:", error.message);
    return Response.json([], { status: 502 });
  }
}
