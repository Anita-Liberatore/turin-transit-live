import { ref, shallowRef } from 'vue'
import mqtt from 'mqtt'

const BROKER        = 'wss://mapi.5t.torino.it/scre'
const BATCH_MS      = 250
const STALE_MS      = 5 * 60 * 1000
const SWEEP_MS      = 60 * 1000
const MAX_TRAIL     = 24
const TORINO_BOUNDS = { latMin: 44, latMax: 46, lngMin: 7, lngMax: 8.5 }
const LINE_PATTERN  = /^\d+[A-Z]*$/

// Stato singleton condiviso tra tutti i chiamanti.
// `vehicles` è uno shallowRef sostituito (mai mutato) a ogni flush: evita che Vue
// renda reattivi in profondità centinaia di mezzi con le relative trail.
const vehicles   = shallowRef({})
const updateTick = ref(0)
const connected  = ref(false)
const connecting = ref(false)
const error      = ref(null)
let client     = null
let batch      = {}
let batchTimer = null
let sweepTimer = null

function parseTopic(topic) {
  const parts = topic.split('/')
  const raw = parts.find(p => LINE_PATTERN.test(p) && p !== '0') ?? parts[1] ?? '?'
  return raw.replace(/U$/, '')
}

function isInTorino(lat, lng) {
  return lat >= TORINO_BOUNDS.latMin && lat <= TORINO_BOUNDS.latMax
      && lng >= TORINO_BOUNDS.lngMin && lng <= TORINO_BOUNDS.lngMax
}

function flushBatch() {
  batchTimer = null
  if (Object.keys(batch).length === 0) return
  vehicles.value = { ...vehicles.value, ...batch }
  batch = {}
  updateTick.value++
}

function scheduleBatch() {
  if (!batchTimer) batchTimer = setTimeout(flushBatch, BATCH_MS)
}

function sweepStale() {
  const cutoff = Date.now() - STALE_MS
  const entries = Object.entries(vehicles.value)
  const fresh = entries.filter(([, v]) => v.lastSeen >= cutoff)
  if (fresh.length === entries.length) return
  vehicles.value = Object.fromEntries(fresh)
  updateTick.value++
}

function handleMessage(topic, payload) {
  try {
    const data = JSON.parse(payload.toString())
    if (!Array.isArray(data) || data.length < 2) return

    const [lat, lng, heading, speed, tripId, direction, nextStop] = data
    const flatLat = parseFloat(lat)
    const flatLng = parseFloat(lng)
    if (!Number.isFinite(flatLat) || !Number.isFinite(flatLng) || !isInTorino(flatLat, flatLng)) return

    const id = tripId || topic
    const previous = batch[id] ?? vehicles.value[id] ?? {}
    const trail = [...(previous.trail ?? [])]
    const last = trail[trail.length - 1]

    if (!last || last[0] !== flatLat || last[1] !== flatLng) {
      trail.push([flatLat, flatLng])
      if (trail.length > MAX_TRAIL) trail.shift()
    }

    batch[id] = {
      ...previous,
      id,
      line:      parseTopic(topic),
      lat:       flatLat,
      lng:       flatLng,
      heading:   parseFloat(heading) || 0,
      speed:     parseFloat(speed)   || 0,
      direction: direction || '',
      nextStop:  nextStop ? String(nextStop).replace('gtt:', '') : '',
      trail,
      lastSeen:  Date.now(),
    }

    scheduleBatch()
  } catch { /* payload malformato */ }
}

function connect() {
  disconnect()
  vehicles.value   = {}
  batch            = {}
  updateTick.value = 0
  error.value      = null
  connecting.value = true

  try {
    client = mqtt.connect(BROKER, {
      keepalive:       30,
      reconnectPeriod: 5000,
      connectTimeout:  10000,
      clean:           true,
    })

    client.on('connect', () => {
      connected.value  = true
      connecting.value = false
      client.subscribe('#')
      clearInterval(sweepTimer)
      sweepTimer = setInterval(sweepStale, SWEEP_MS)
    })

    client.on('message', handleMessage)
    client.on('error',     err => { error.value = err.message; connected.value = false; connecting.value = false })
    client.on('close',     ()  => { connected.value = false })
    client.on('reconnect', ()  => { connecting.value = true; error.value = null })
  } catch (e) {
    error.value      = e.message
    connecting.value = false
  }
}

function disconnect() {
  clearTimeout(batchTimer)
  clearInterval(sweepTimer)
  batchTimer = null
  sweepTimer = null
  if (client) { try { client.end(true) } catch { /* ignora */ } client = null }
  connected.value  = false
  connecting.value = false
  batch = {}
}

// onUnmounted non registrato qui: VehicleMap gestisce disconnect() esplicitamente
export function useMqttVehicles() {
  return { vehicles, updateTick, connected, connecting, error, connect, disconnect }
}
