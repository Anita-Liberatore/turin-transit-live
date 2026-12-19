<template>
  <section class="stop-chips" :aria-label="label">
    <h2 class="stop-chips__label">{{ label }}</h2>
    <ul class="stop-chips__list">
      <li v-for="stop in stops" :key="stop.id">
        <button
          type="button"
          class="stop-chips__chip"
          :class="{ 'stop-chips__chip--highlight': highlight }"
          @click="$emit('select', stop)"
        >
          <AppIcon :name="icon" size="xs" />
          {{ stop.name || `Fermata #${stop.id}` }}
        </button>
      </li>
    </ul>
  </section>
</template>

<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps({
  label:     { type: String,  required: true },
  icon:      { type: String,  required: true },
  stops:     { type: Array,   required: true },
  highlight: { type: Boolean, default: false },
})

defineEmits(['select'])
</script>

<style scoped>
.stop-chips {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.stop-chips__label {
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-muted);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.stop-chips__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  list-style: none;
  margin: 0;
  padding: 0;
}

.stop-chips__chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-full);
  background: var(--color-bg-card);
  color: var(--color-text-secondary);
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-medium);
  cursor: pointer;
  transition: border-color var(--transition-fast), color var(--transition-fast);
}

.stop-chips__chip:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.stop-chips__chip--highlight {
  border-color: color-mix(in srgb, var(--color-accent) 50%, transparent);
  color: var(--color-accent-dark);
  background: color-mix(in srgb, var(--color-accent) 10%, transparent);
}

.stop-chips__chip--highlight:hover {
  border-color: var(--color-accent);
  color: var(--color-accent-dark);
  background: color-mix(in srgb, var(--color-accent) 18%, transparent);
}
</style>
