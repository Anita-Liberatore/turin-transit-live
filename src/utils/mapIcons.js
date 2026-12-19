import L from 'leaflet'
import { lineColor } from '@/utils/lineColors'
import { escapeHtml } from '@/utils/formatText'

export function makeBusIcon(vehicle) {
  const heading = vehicle.heading || 0
  const color   = lineColor(vehicle.line)

  return L.divIcon({
    className: '',
    html: `
      <div class="bus-icon" style="transform:rotate(${heading}deg)">
        <svg class="bus-icon__arrow" viewBox="0 0 24 10" xmlns="http://www.w3.org/2000/svg">
          <polygon points="12,0 24,10 0,10" fill="${color}"/>
        </svg>
        <div class="bus-icon__body" style="background:${color}">
          <span class="bus-icon__num" style="transform:rotate(${-heading}deg)">${escapeHtml(vehicle.line)}</span>
        </div>
      </div>`,
    iconSize: [40, 48],
    iconAnchor: [20, 29],
    popupAnchor: [0, -32],
  })
}

export function makeVehiclePopup(vehicle) {
  const line     = escapeHtml(vehicle.line)
  const nextStop = vehicle.nextStop ? escapeHtml(vehicle.nextStop) : 'non disponibile'
  return `<div style="font-size:0.96rem;line-height:1.4">
    <strong>Linea ${line}</strong><br>
    Prossima fermata: <strong>${nextStop}</strong><br>
    Clicca sul marker per i dettagli.
  </div>`
}

export function makeLocationIcon() {
  return L.divIcon({
    className: '',
    html: '<div class="location-dot"><div class="location-dot__pulse"></div><div class="location-dot__core"></div></div>',
    iconSize:   [20, 20],
    iconAnchor: [10, 10],
  })
}
