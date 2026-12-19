import { usePersistentRef } from './usePersistentRef'

const MAX = 3

const history = usePersistentRef('gtt_stop_history', [])

export function useStopHistory() {
  function addToHistory(stop) {
    history.value = [stop, ...history.value.filter(h => h.id !== stop.id)].slice(0, MAX)
  }

  function removeFromHistory(id) {
    history.value = history.value.filter(h => h.id !== id)
  }

  return { history, addToHistory, removeFromHistory }
}
