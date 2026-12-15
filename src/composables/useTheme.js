import { ref } from 'vue'

const STORAGE_KEY = 'gtt_theme'

function getInitial() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref('light')

function apply(t) {
  document.documentElement.setAttribute('data-theme', t)
  theme.value = t
  localStorage.setItem(STORAGE_KEY, t)
}

export function useTheme() {
  return {
    theme,
    toggleTheme: () => apply(theme.value === 'dark' ? 'light' : 'dark'),
    initTheme:   () => apply(getInitial()),
  }
}
