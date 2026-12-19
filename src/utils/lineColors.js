const DEFAULT_COLOR = '#c0392b'

const COLOR_MAP = [
  [9,   '#e63329'],
  [19,  '#e67e22'],
  [39,  '#27ae60'],
  [59,  '#2980b9'],
  [79,  '#8e44ad'],
  [99,  '#16a085'],
]

export function lineColor(line) {
  const n = parseInt(line, 10)
  if (!Number.isFinite(n)) return DEFAULT_COLOR
  return COLOR_MAP.find(([max]) => n <= max)?.[1] ?? DEFAULT_COLOR
}
