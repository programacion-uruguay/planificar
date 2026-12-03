/**
 * Componente: Resumen compacto de la semana (próxima clase y métricas clave).
 * @module components/SummaryBar
 */

import { DAYS } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { daysUntil, toMinutes } from '../utils/time.js';

function findNextClass(courses, now) {
  const jsToDay = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes' };
  const todayName = jsToDay[now.getDay()];
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const todayIdx = todayName ? DAYS.indexOf(todayName) : -1;

  const ranked = courses
    .map((c) => {
      const dayIdx = DAYS.indexOf(c.day);
      let distance = dayIdx - (todayIdx === -1 ? -1 : todayIdx);
      if (todayIdx !== -1 && dayIdx === todayIdx && toMinutes(c.end) <= nowMin) distance += 7;
      if (distance < 0) distance += 7;
      return { c, key: distance * 1440 + toMinutes(c.start) };
    })
    .sort((a, b) => a.key - b.key);

  if (!ranked.length) return null;
  const { c } = ranked[0];
  const isNow = c.day === todayName && toMinutes(c.start) <= nowMin && toMinutes(c.end) > nowMin;
  const isToday = c.day === todayName && !isNow;
  return { course: c, when: isNow ? 'Ahora' : isToday ? 'Hoy' : c.day };
}

export function renderSummaryBar(container, state, { now = new Date() } = {}) {
  const next = findNextClass(state.courses, now);
  const total = state.courses.length;
  const avg = total
    ? Math.round(state.courses.reduce((a, c) => a + (c.total ? c.present / c.total : 0), 0) / total * 100)
    : 0;
  const kits = state.courses.flatMap((c) => c.kits || []);
  const pending = kits.filter((k) => !k.ready).length;
  const upcoming = state.specials
    .filter((s) => daysUntil(s.date, now) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))[0];

  container.innerHTML = `
    <div class="stat stat-next">
      <span class="stat-label">${next ? next.when : 'Próxima clase'}</span>
      ${
        next
          ? `<button type="button" class="stat-link" data-open-course="${next.course.id}">
               <strong>${escapeHtml(next.course.name)}</strong>
               <span>${next.course.start}–${next.course.end}${next.course.room ? ` · ${escapeHtml(next.course.room)}` : ''}</span>
             </button>`
          : '<strong class="stat-value">—</strong>'
      }
    </div>
    <div class="stat">
      <span class="stat-label">Clases por semana</span>
      <strong class="stat-value">${total}</strong>
    </div>
    <div class="stat">
      <span class="stat-label">Asistencia promedio</span>
      <strong class="stat-value">${avg}%</strong>
    </div>
    <div class="stat">
      <span class="stat-label">Materiales pendientes</span>
      <strong class="stat-value">${pending}</strong>
    </div>
    <div class="stat">
      <span class="stat-label">Próxima fecha</span>
      <strong class="stat-value stat-small">${upcoming ? `⭐ ${escapeHtml(upcoming.title)}` : '—'}</strong>
    </div>
  `;
}
