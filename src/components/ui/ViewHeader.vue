<template>
  <header class="view-header">
    <AppIcon :name="icon" size="md" class="view-header__icon" />
    <h1 class="view-header__title">{{ title }}</h1>
  </header>
</template>

<script setup>
import AppIcon from '@/components/ui/AppIcon.vue'

defineProps({
  icon:  { type: String, required: true },
  title: { type: String, required: true },
})
</script>

<style scoped>
.view-header {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  background: linear-gradient(105deg, var(--gtt-imperial) 0%, var(--gtt-french) 60%, var(--gtt-azure) 100%);
  border-radius: var(--radius-full);
  padding: var(--space-4) var(--space-5);
  width: 100%;
  flex-shrink: 0;
}

.view-header__icon  { color: #ffffff; flex-shrink: 0; }

.view-header__title {
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-extrabold);
  letter-spacing: -0.01em;
  color: #ffffff;
}

@media (max-width: 599px) {
  .view-header { border-radius: var(--radius-xl); }
}

@media (min-width: 600px) {
  .view-header__title { font-size: var(--font-size-3xl); }
}
</style>
