export async function onRequestGet(context) {
  try {
    // Cloudflare Pages catch-all params may be a string rather than an array.
    const rawPath = context.params.path;
    const parts = Array.isArray(rawPath)
      ? rawPath
      : typeof rawPath === "string"
        ? rawPath.split("/").filter(Boolean)
        : [];

    const upstreamUrl = new URL(
      "https://api.sleeper.app/v1/" + parts.map(part => encodeURIComponent(part)).join("/")
    );
    upstreamUrl.search = new URL(context.request.url).search;

    const upstream = await fetch(upstreamUrl.toString(), {
      headers: { "Accept": "application/json" },
      // Cache identical league, roster, state, and matchup requests at the edge.
      // A short TTL keeps live-week scores fresh while avoiding duplicate
      // upstream calls from every visitor and every page refresh.
      cf: { cacheTtl: 60, cacheEverything: true }
    });

    const headers = new Headers();
    headers.set("Content-Type", upstream.headers.get("Content-Type") || "application/json");
    headers.set("Cache-Control", "public, max-age=15, s-maxage=60");
    headers.set("Access-Control-Allow-Origin", "*");

    return new Response(upstream.body, {
      status: upstream.status,
      headers
    });
  } catch (error) {
    return Response.json(
      { error: "Sleeper API request failed", detail: String(error) },
      { status: 502 }
    );
  }
}
