const UPSTREAM = 'https://www.gtt.to.it'
const ALLOWED_ORIGINS = ['https://andumabus.com', 'https://www.andumabus.com', 'http://localhost:5173']
const ALLOWED_PATH = /^\/cms\//
const CACHE_TTL_S = 15

export default {
  async fetch(request) {
    const origin = request.headers.get('Origin')
    const cors = {
      'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
      'Vary': 'Origin',
    }

    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: { ...cors, 'Access-Control-Allow-Methods': 'GET', 'Access-Control-Max-Age': '86400' },
      })
    }
    if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: cors })

    const url = new URL(request.url)
    const path = url.pathname.replace(/^\/gtt-proxy/, '')
    if (!ALLOWED_PATH.test(path)) return new Response('Not found', { status: 404, headers: cors })

    try {
      const upstream = await fetch(UPSTREAM + path + url.search, {
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AndumaBus/1.0)', 'Accept': request.headers.get('Accept') ?? '*/*' },
        cf: { cacheEverything: true, cacheTtl: CACHE_TTL_S },
      })
      const headers = new Headers(upstream.headers)
      Object.entries(cors).forEach(([k, v]) => headers.set(k, v))
      return new Response(upstream.body, { status: upstream.status, headers })
    } catch {
      return new Response('GTT non raggiungibile', { status: 502, headers: cors })
    }
  },
}
