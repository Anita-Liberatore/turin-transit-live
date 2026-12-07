<template>
  <main class="map-view">
    <div class="map-view__inner">
      <ViewHeader icon="map" title="Mappa Live" />
      <VehicleMap class="map-view__map" />
    </div>
  </main>
</template>

<script setup>
import ViewHeader from '@/components/ui/ViewHeader.vue'
import VehicleMap from '@/components/transit/VehicleMap.vue'
</script>

<style scoped>
.map-view {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: var(--space-4);
}

.map-view__inner {
  max-width: var(--container-max);
  margin: 0 auto;
  width: 100%;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.map-view__map { flex: 1; }

@media (max-width: 599px) {
  .map-view { padding: var(--space-3); }
  .map-view__inner { gap: var(--space-3); }
}

@media (min-width: 600px) {
  .map-view { padding: var(--space-6); }
}
</style>
