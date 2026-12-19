import { usePersistentRef } from './usePersistentRef'

const MAX = 10

const favorites = usePersistentRef('gtt_favorites', [])

export function useFavorites() {
  const isFavorite = stopId => favorites.value.some(f => f.id === stopId)

  function toggleFavorite(stop) {
    favorites.value = isFavorite(stop.id)
      ? favorites.value.filter(f => f.id !== stop.id)
      : [{ id: stop.id, name: stop.name, address: stop.address }, ...favorites.value].slice(0, MAX)
  }

  return { favorites, isFavorite, toggleFavorite }
}
