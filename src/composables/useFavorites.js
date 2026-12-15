import { ref } from 'vue'

const KEY = 'gtt_favorites'
const MAX = 10

function load() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}

const favorites = ref(load())

export function useFavorites() {
  function isFavorite(stopId) {
    return favorites.value.some(f => f.id === stopId)
  }

  function toggleFavorite(stop) {
    if (isFavorite(stop.id)) {
      favorites.value = favorites.value.filter(f => f.id !== stop.id)
    } else {
      favorites.value = [{ id: stop.id, name: stop.name, address: stop.address }, ...favorites.value].slice(0, MAX)
    }
    localStorage.setItem(KEY, JSON.stringify(favorites.value))
  }

  return { favorites, isFavorite, toggleFavorite }
}
