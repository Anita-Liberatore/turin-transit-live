import { formatDirection } from '@/utils/formatText'

const GTT_ORIGIN = 'https://www.gtt.to.it'
const PROXY      = import.meta.env.VITE_GTT_PROXY ?? '/gtt-proxy'
const BASE_URL   = `${PROXY}/cms/index.php`
const ARRIVI_URL = `${PROXY}/cms/percorari/arrivi`
const URBANO_URL = `${PROXY}/cms/percorari/urbano`
const REQUEST_TIMEOUT_MS = 10_000

async function request(url) {
  try {
    return await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch (e) {
    throw e.name === 'TimeoutError' ? new Error('GTT non risponde, riprova tra poco') : e
  }
}

const urbanoUrl = params => `${URBANO_URL}?${new URLSearchParams({ bacino: 'U', Regol: 'GE', ...params })}`

export async function fetchStopInfo(stopId) {
  const res = await request(`${ARRIVI_URL}?palina=${encodeURIComponent(stopId)}&view=palina`)
  if (!res.ok) return null
  const html = await res.text()

  const nameMatch    = html.match(/<strong><u>\d+\s*-\s*([^<]+)<\/u><\/strong>/)
  const addressMatch = html.match(/Fermata:\s*<strong>[^<]+<\/strong><br>([^<]+)<\/p>/)

  if (!nameMatch) return null

  return {
    name:    formatDirection(nameMatch[1].trim()),
    address: addressMatch ? formatDirection(addressMatch[1].trim()) : null,
  }
}

export async function searchStopsByName(query) {
  if (!query) return []

  const url = `${BASE_URL}?option=com_gtt&view=palinejson&term=${encodeURIComponent(query)}`
  const res = await request(url)
  if (!res.ok) {
    throw new Error(`Ricerca fermata non disponibile (${res.status})`)
  }

  return normalizeSearchPayload(await res.json())
}

function normalizeSearchPayload(payload) {
  const items = [payload, payload.data, payload.items, payload.results].find(Array.isArray) ?? []
  return items.map(normalizeStopSuggestion).filter(Boolean)
}

async function fetchPageText(url) {
  const res = await request(url)
  if (!res.ok) throw new Error(`Impossibile caricare i percorsi (${res.status})`)
  return await res.text()
}

export async function fetchLineRouteVariants(line) {
  if (!line) return []
  const html = await fetchPageText(urbanoUrl({ view: 'percorsi', linea: line }))
  const variants = []
  const linkRe = /<a[^>]+href="([^"]*view=percorso[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi

  let match
  while ((match = linkRe.exec(html)) !== null) {
    const href = match[1].replace(/&amp;/g, '&')
    const title = match[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (!title) continue

    const absolute = new URL(href, GTT_ORIGIN)
    if (!absolute.protocol.startsWith('https')) continue
    const percorso = absolute.searchParams.get('percorso')
    const verso = absolute.searchParams.get('verso')
    if (!percorso || !verso) continue

    variants.push({
      line,
      percorso,
      verso,
      description: title,
      href: absolute.toString(),
    })
  }

  return variants
}

export async function fetchRouteShapes(line, percorso, verso) {
  if (!line || !percorso || !verso) return []
  const html = await fetchPageText(urbanoUrl({ view: 'percorso', linea: line, percorso, verso }))
  const shapes = []
  const polylineRe = /new\s+L\.Polyline\s*\(\s*\[([\s\S]*?)\]\s*,\s*\{[\s\S]*?\}\s*\)/gi
  let match

  while ((match = polylineRe.exec(html)) !== null) {
    const coords = []
    const coordRe = /new\s+L\.LatLng\s*\(\s*([\d\.\-]+)\s*,\s*([\d\.\-]+)\s*\)/gi
    let coord
    while ((coord = coordRe.exec(match[1])) !== null) {
      const lat = parseFloat(coord[1])
      const lng = parseFloat(coord[2])
      if (Number.isFinite(lat) && Number.isFinite(lng)) coords.push([lat, lng])
    }

    if (coords.length > 1) {
      shapes.push(coords)
    }
  }

  return shapes
}

function normalizeStopSuggestion(item) {
  const stopNumber = String(item.value ?? item.id ?? item.palina ?? item.codice ?? item.stopId ?? '')
  const stopName = String(item.data ?? item.label ?? item.name ?? item.nome ?? item.titolo ?? item.description ?? item.desc ?? '')
  const subtitleParts = []

  if (item.localita) subtitleParts.push(String(item.localita))
  if (item.bacino) subtitleParts.push(`bacino ${String(item.bacino)}`)

  const subtitle = subtitleParts.length ? subtitleParts.join(' · ') : null

  if (!stopNumber || !stopName) return null

  return {
    id: stopNumber,
    stopNumber,
    stopName,
    subtitle,
    raw: item,
  }
}

export async function fetchStopLines(stopId) {
  const url = `${BASE_URL}?option=com_gtt&task=palina.getTransitiOld&palina=${encodeURIComponent(stopId)}&realtime=true`
  const res = await request(url)
  if (!res.ok) throw new Error(`Fermata ${stopId} non disponibile (${res.status})`)
  const data = await res.json()
  if (!Array.isArray(data)) throw new Error('Risposta API non valida')
  const lines = data
    .map(normalizeStopLine)
    .filter(line => line.times.length > 0)

  if (!lines.length) {
    throw new Error(`Fermata ${stopId} non trovata o senza passaggi disponibili.`)
  }

  return lines
}

function normalizeStopLine(raw) {
  const realtimeTimes = raw.PassaggiRT ?? []
  const hasRealtime   = realtimeTimes.length > 0

  // Prova a interpretare i tempi RT come minuti (intero)
  const minuteValues = realtimeTimes.map(t => {
    const n = parseInt(t, 10)
    return Number.isNaN(n) ? null : n
  })
  const hasMinutes = hasRealtime && minuteValues.every(n => n !== null)

  return {
    line:         raw.Linea,
    direction:    formatDirection(raw.Direzione),
    times:        hasRealtime ? realtimeTimes : parseScheduled(raw.PassaggiPR ?? []),
    fetchedAt:    hasMinutes ? Date.now() : null,
    minuteValues: hasMinutes ? minuteValues : null,
    isScheduled:  !hasRealtime,
    hasAlert:     !!raw.Avviso,
  }
}

function parseScheduled(times) {
  return times.map(t => t.replace(/[^\d:]/g, ''))
}
