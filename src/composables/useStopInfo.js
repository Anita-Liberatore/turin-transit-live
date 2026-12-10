import { ref, watch } from 'vue'
import { fetchStopInfo } from '@/services/gttApi'

export function useStopInfo(stopId) {
  const info    = ref(null)
  const loading = ref(false)
  const error   = ref(null)
  let requestId = 0

  async function load(id) {
    if (!id) {
      info.value = null
      error.value = null
      return
    }

    const currentRequest = ++requestId
    loading.value = true
    error.value = null

    try {
      const result = await fetchStopInfo(id)
      if (currentRequest !== requestId) return
      info.value = result
    } catch (e) {
      if (currentRequest !== requestId) return
      info.value = null
      error.value = e.message
    } finally {
      if (currentRequest === requestId) loading.value = false
    }
  }

  watch(stopId, load, { immediate: true })

  return { info, loading, error }
}
