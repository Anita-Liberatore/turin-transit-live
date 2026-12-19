<template>
  <main class="stops-view">
    <div class="stops-view__inner">

      <ViewHeader icon="bus" title="Fermate" />

      <SearchBar
        v-model="inputStop"
        placeholder="Numero o nome fermata"
        button-label="Cerca"
        variant="yellow"
        class="stops-view__search"
        :input-attrs="{ inputmode: 'search', enterkeyhint: 'search', autocomplete: 'off' }"
        @search="searchOnDemand"
      />

      <StopChipList
        v-if="favorites.length"
        label="Preferiti"
        icon="star"
        highlight
        :stops="favorites"
        @select="openStopFromChip"
      />

      <StopChipList
        v-if="showHistory"
        label="Recenti"
        icon="clock"
        :stops="stopHistory"
        @select="openStopFromChip"
      />

      <div class="stops-view__suggestions" v-if="showSuggestions">
        <div class="stops-view__suggestions-header">
          <span>Risultati suggeriti</span>
          <button type="button" class="stops-view__suggestions-clear" @click="clearSearchResults">Annulla</button>
        </div>

        <ul v-if="searchResults.length" class="stops-view__suggestions-list">
          <li v-for="result in searchResults" :key="result.id">
            <button type="button" class="stops-view__suggestion" @click="selectSuggestion(result)">
              <div class="stops-view__suggestion-main">
                <div>
                  <span class="stops-view__suggestion-label">{{ result.stopName }}</span>
                </div>
                <span class="stops-view__suggestion-badge">#{{ result.stopNumber }}</span>
              </div>
            </button>
          </li>
        </ul>

        <p v-else-if="showNoResults" class="stops-view__search-empty">
          Nessuna fermata trovata per "{{ inputStopTrimmed }}"
        </p>

        <p v-else-if="searchLoading" class="stops-view__search-loading">
          Ricerca in corso…
        </p>

        <p v-else-if="searchError" class="stops-view__search-error">
          {{ searchError }}
        </p>
      </div>

      <StopCardSkeleton v-if="showStopSkeleton" />
      <StopCard
        v-else-if="activeStopId"
        :stop-id="activeStopId"
        :stop-name="stopName ?? null"
        :stop-address="stopInfo?.address ?? null"
        :lines="lines"
        :loading="loading"
        :error="stopCardError"
        @refresh="refresh"
        @close="activeStopId = ''"
      />

      <div v-else class="stops-view__empty">
        <div class="stops-view__empty-icon">
          <AppIcon name="bus" size="xl" />
        </div>
        <h2>Nessuna fermata</h2>
        <p>Inserisci un numero di fermata per vedere le partenze</p>
      </div>

    </div>
  </main>
</template>

<script setup>
import { computed, ref, watch, onUnmounted } from 'vue'
import { useRoute } from 'vue-router'
import ViewHeader from '@/components/ui/ViewHeader.vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import SearchBar from '@/components/ui/SearchBar.vue'
import StopCard from '@/components/transit/StopCard.vue'
import StopCardSkeleton from '@/components/transit/StopCardSkeleton.vue'
import StopChipList from '@/components/transit/StopChipList.vue'
import { useStopDepartures } from '@/composables/useStopDepartures'
import { useStopInfo }       from '@/composables/useStopInfo'
import { useStopSearch }      from '@/composables/useStopSearch'
import { useStopHistory }     from '@/composables/useStopHistory'
import { useFavorites }       from '@/composables/useFavorites'

const route = useRoute()

const inputStop       = ref('')
const activeStopId    = ref('')
const selectedResult  = ref(null)
let searchTimer       = null
const SEARCH_DEBOUNCE_MS = 300
const MIN_QUERY_LENGTH   = 2
const isStopNumber = value => /^\d+$/.test(value)

const { lines, loading, error, refresh } = useStopDepartures(activeStopId)
const { info: stopInfo, loading: stopInfoLoading, error: stopInfoError } = useStopInfo(activeStopId)
const { results: searchResults, loading: searchLoading, error: searchError, search: searchByName, clear: clearSearchResults } = useStopSearch()
const { history: stopHistory, addToHistory } = useStopHistory()
const { favorites } = useFavorites()

const inputStopTrimmed = computed(() => inputStop.value.trim())
const stopName = computed(() => selectedResult.value?.stopName || stopInfo.value?.name)
const showStopSkeleton = computed(() => {
  return !!activeStopId.value
      && !error.value
      && lines.value.length === 0
      && (loading.value || stopInfoLoading.value)
})

const stopCardError = computed(() => {
  if (error.value) {
    if (/non trovata|senza passaggi/i.test(error.value)) {
      return error.value
    }

    return 'Non riesco a caricare gli orari della fermata. Controlla la connessione o riprova tra poco.'
  }

  if (stopInfoError.value && lines.value.length === 0) {
    return 'Non riesco a recuperare i dati della fermata. Controlla la connessione o riprova tra poco.'
  }

  return null
})
const showNoResults = computed(() => {
  return (
    !searchLoading.value &&
    !searchError.value &&
    inputStopTrimmed.value.length >= MIN_QUERY_LENGTH &&
    !isStopNumber(inputStopTrimmed.value) &&
    searchResults.value.length === 0
  )
})
const showSuggestions = computed(() => {
  return !!inputStopTrimmed.value && !activeStopId.value && (
    searchLoading.value || searchError.value || searchResults.value.length > 0 || showNoResults.value
  )
})
const showHistory = computed(() => !inputStopTrimmed.value && !activeStopId.value && stopHistory.value.length > 0)

function openStop(id, result = null) {
  activeStopId.value = id
  selectedResult.value = result
  inputStop.value = ''
  clearSearchResults()
}

const selectSuggestion = result => openStop(result.id, result)
const openStopFromChip = stop => openStop(stop.id, { id: stop.id, stopName: stop.name })

async function searchOnDemand() {
  const query = inputStopTrimmed.value
  if (!query) return

  if (isStopNumber(query)) {
    openStop(query)
    return
  }

  await searchByName(query)
}

watch(activeStopId, val => {
  if (val && window.innerWidth < 768) {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
})

watch(stopInfo, info => {
  if (info && activeStopId.value) {
    addToHistory({ id: activeStopId.value, name: info.name || stopName.value, address: info.address || null })
  }
})

watch(inputStop, query => {
  clearTimeout(searchTimer)
  const trimmed = query.trim()

  if (trimmed.length < MIN_QUERY_LENGTH || isStopNumber(trimmed)) {
    clearSearchResults()
    return
  }

  searchTimer = setTimeout(() => searchByName(trimmed), SEARCH_DEBOUNCE_MS)
})

onUnmounted(() => clearTimeout(searchTimer))

watch(
  () => route.query.stop,
  val => {
    if (val) openStop(String(val))
  },
  { immediate: true }
)
</script>

<style scoped>
.stops-view {
  flex: 1;
  padding: var(--space-5) var(--space-4);
}

.stops-view__inner {
  max-width: 640px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: var(--space-5);
}

.stops-view__search {
  width: 100%;
}


.stops-view__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-16) var(--space-4);
  text-align: center;
  color: var(--color-text-muted);
}

.stops-view__empty-icon {
  width: 72px;
  height: 72px;
  border-radius: var(--radius-2xl);
  background: var(--color-bg-elevated);
  display: flex;
  align-items: center;
  justify-content: center;
}

.stops-view__empty h2 {
  font-size: var(--font-size-lg);
  color: var(--color-text-secondary);
}

.stops-view__empty p {
  font-size: var(--font-size-sm);
  max-width: 280px;
}

@media (max-width: 599px) {
  .stops-view {
    padding: var(--space-3);
  }

  .stops-view__inner {
    gap: var(--space-3);
  }
}

@media (min-width: 600px) {
  .stops-view {
    padding: var(--space-8) var(--space-6);
  }
}

.stops-view__suggestions {
  background: var(--color-bg-card);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: var(--space-4);
}

.stops-view__suggestions-header {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  align-items: center;
  margin-bottom: var(--space-3);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.stops-view__suggestions-clear {
  background: transparent;
  border: none;
  color: var(--color-primary);
  cursor: pointer;
  font-weight: var(--font-weight-medium);
}

.stops-view__suggestions-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: var(--space-2);
}

.stops-view__suggestion {
  width: 100%;
  text-align: left;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background: var(--color-bg);
  padding: var(--space-4);
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: var(--color-text-primary);
  cursor: pointer;
  transition: transform var(--transition-fast), box-shadow var(--transition-fast), border-color var(--transition-fast);
}

.stops-view__suggestion:hover,
.stops-view__suggestion:focus-visible {
  border-color: var(--color-primary);
  background: var(--color-bg-elevated);
  transform: translateY(-1px);
  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.08);
}

.stops-view__suggestion-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.stops-view__suggestion-label {
  font-weight: var(--font-weight-bold);
  font-size: var(--font-size-md);
}

.stops-view__suggestion-badge {
  background: var(--color-primary-light);
  color: #fff;
  padding: 0.35rem 0.8rem;
  border-radius: var(--radius-full);
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-bold);
  white-space: nowrap;
}

.stops-view__search-error,
.stops-view__search-loading,
.stops-view__search-empty {
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
}

.stops-view__search-error {
  color: var(--color-danger);
}
</style>
