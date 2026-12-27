const COOKIE_NAME = "ftpmovie_vid";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,199}$/i;

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...extraHeaders }
  });
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    if (part.slice(0, index).trim() === name) return part.slice(index + 1).trim();
  }
  return null;
}

function newVisitorId() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
}

async function hashVisitorId(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, "0")).join("");
}

async function handleViews(request, env, slug) {
  if (!SLUG_RE.test(slug)) return json({ error: "Invalid post slug" }, 400);
  if (request.method !== "GET" && request.method !== "POST") {
    return json({ error: "Method not allowed" }, 405, { allow: "GET, POST" });
  }

  if (request.method === "GET") {
    const row = await env.DB.prepare("SELECT views FROM post_views WHERE slug = ?").bind(slug).first();
    return json({ views: row?.views || 0, counted: false });
  }

  let visitor = getCookie(request, COOKIE_NAME);
  const needsCookie = !visitor || !/^[a-f0-9]{64}$/i.test(visitor);
  if (needsCookie) visitor = newVisitorId();
  const visitorHash = await hashVisitorId(visitor);
  const now = Math.floor(Date.now() / 1000);

  const result = await env.DB.prepare(`
    INSERT INTO view_visitors (slug, visitor_id, last_viewed)
    VALUES (?, ?, ?)
    ON CONFLICT(slug, visitor_id) DO UPDATE SET last_viewed = excluded.last_viewed
    WHERE view_visitors.last_viewed <= excluded.last_viewed - 86400
  `).bind(slug, visitorHash, now).run();

  const counted = (result.meta?.changes || 0) > 0;
  if (counted) {
    await env.DB.prepare(`
      INSERT INTO post_views (slug, views) VALUES (?, 1)
      ON CONFLICT(slug) DO UPDATE SET views = views + 1
    `).bind(slug).run();
  }

  const row = await env.DB.prepare("SELECT views FROM post_views WHERE slug = ?").bind(slug).first();
  const headers = needsCookie
    ? { "set-cookie": `${COOKIE_NAME}=${visitor}; Path=/; Max-Age=${COOKIE_MAX_AGE}; HttpOnly; Secure; SameSite=Lax` }
    : {};
  return json({ views: row?.views || 0, counted }, 200, headers);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/views/")) {
      const slug = decodeURIComponent(url.pathname.slice("/api/views/".length));
      try {
        return await handleViews(request, env, slug);
      } catch (error) {
        return json({ error: "View counter temporarily unavailable" }, 503);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
