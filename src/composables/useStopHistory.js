import { ref } from 'vue'

const KEY = 'gtt_stop_history'
const MAX = 3

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}

const history = ref(load())

export function useStopHistory() {
  function addToHistory(stop) {
    history.value = [stop, ...history.value.filter(h => h.id !== stop.id)].slice(0, MAX)
    localStorage.setItem(KEY, JSON.stringify(history.value))
  }

  function removeFromHistory(id) {
    history.value = history.value.filter(h => h.id !== id)
    localStorage.setItem(KEY, JSON.stringify(history.value))
  }

  return { history, addToHistory, removeFromHistory }
}
