/**
 * Asigna un tono de color a cada grupo.
 * Los grupos se numeran en orden de aparición, así hasta 8 grupos tienen colores distintos.
 * El mismo grupo mantiene su color mientras no se eliminen grupos anteriores.
 * @module utils/color
 */

import { CALENDAR } from '../config/constants.js';

let toneMap = new Map();

/** Recalcula la paleta a partir de las clases cargadas (llamar antes de renderizar). */
export function setTonePalette(courses) {
  toneMap = new Map();
  for (const c of courses) {
    const key = String(c.name || '').trim().toLowerCase();
    if (!toneMap.has(key)) toneMap.set(key, toneMap.size % CALENDAR.tones);
  }
}

/** Respaldo determinístico para nombres que aún no están en la paleta. */
function hashTone(name) {
  let hash = 0;
  for (const ch of String(name || '')) {
    hash = (hash * 31 + ch.codePointAt(0)) >>> 0;
  }
  return hash % CALENDAR.tones;
}

export function toneForName(name) {
  const key = String(name || '').trim().toLowerCase();
  return toneMap.has(key) ? toneMap.get(key) : hashTone(name);
}
