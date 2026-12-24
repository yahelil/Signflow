// A manual, single-term dictionary lookup. Only official embed IDs go to the client.
export function slugFor(term) {
  const slug = term.trim().toLowerCase().replace(/['’]/g, '').replace(/[ -]+/g, '-');
  return /^[a-z0-9]+(?:-[a-z0-9]+){0,5}$/.test(slug) && slug.length <= 64 ? slug : '';
}

export function findEmbeds(html) {
  const matches = html.matchAll(/\bdata-videoref=["']([a-zA-Z0-9_-]{1,64})["']/g);
  return [...new Set(Array.from(matches, match => match[1]))];
}

let pending = 0;
export async function lookupSign(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 'no-store');
  const reply = (status, refs = []) => res.writeHead(status).end(JSON.stringify({ refs }));
  const term = new URLSearchParams(req.url.split('?')[1]).get('term') || '';
  const slug = slugFor(term);
  if (!slug || req.method !== 'GET') return reply(400);
  if (pending >= 4) return reply(429);
  pending++;
  try {
    const page = await fetch('https://www.signasl.org/sign/' + slug, {
      redirect: 'error', signal: AbortSignal.timeout(8000),
      headers: { Accept: 'text/html' }
    });
    if (page.status === 404) return reply(200);
    if (!page.ok) return reply(502);
    return reply(200, findEmbeds(await page.text()));
  } catch {
    return reply(502);
  } finally {
    pending--;
  }
}
