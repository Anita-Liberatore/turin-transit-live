import { ref } from 'vue'

const STORAGE_KEY = 'gtt_theme'
const THEMES = ['light', 'dark']

function getInitial() {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (THEMES.includes(saved)) return saved
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

const theme = ref(getInitial())

function applyToDocument() {
  document.documentElement.setAttribute('data-theme', theme.value)
}

function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  localStorage.setItem(STORAGE_KEY, theme.value)
  applyToDocument()
}

export function useTheme() {
  return { theme, toggleTheme, initTheme: applyToDocument }
}
