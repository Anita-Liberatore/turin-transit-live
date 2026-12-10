import { ref, watch, onUnmounted } from 'vue'
import { fetchStopLines } from '@/services/gttApi'

const REFRESH_INTERVAL_MS = 30_000

export function useStopDepartures(stopId) {
  const lines   = ref([])
  const loading = ref(false)
  const error   = ref(null)
  let timer = null

  async function load() {
    if (!stopId.value) return
    loading.value = true
    error.value = null
    const currentId = stopId.value
    try {
      const result = await fetchStopLines(currentId)
      if (currentId === stopId.value) lines.value = result
    } catch (e) {
      if (currentId === stopId.value) error.value = e.message
    } finally {
      if (currentId === stopId.value) loading.value = false
    }
  }

  function startPolling() {
    clearInterval(timer)
    lines.value = []
    load()
    timer = setInterval(() => {
      if (!loading.value) load()
    }, REFRESH_INTERVAL_MS)
  }

  watch(stopId, val => {
    if (val) startPolling()
    else { clearInterval(timer); lines.value = [] }
  }, { immediate: true })

  onUnmounted(() => clearInterval(timer))

  return { lines, loading, error, refresh: load }
}
