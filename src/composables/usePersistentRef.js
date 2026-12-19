import { ref, watch } from 'vue'

export function usePersistentRef(key, fallback) {
  let initial = fallback
  try {
    const raw = localStorage.getItem(key)
    if (raw !== null) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(fallback) === Array.isArray(parsed)) initial = parsed
    }
  } catch { /* storage non disponibile o JSON corrotto */ }

  const state = ref(initial)

  watch(state, value => {
    try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* quota o modalità privata */ }
  }, { deep: true })

  return state
}
