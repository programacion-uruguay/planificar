/**
 * Componente: Línea de tiempo de fechas especiales con cuenta regresiva.
 * @module components/SpecialsList
 */

import { escapeHtml } from '../utils/dom.js';
import { daysUntil, formatShortDate } from '../utils/time.js';

const TYPE_EMOJI = {
  'Feriado / Vacaciones': '🎉',
  'Jornada institucional': '🏛️',
  'Reunión de familias': '👪',
  'Muestra anual': '🎪',
  'Entrega final': '📦',
  Evaluación: '📝',
  Otro: '⭐'
};

function countdownLabel(n) {
  if (n === 0) return 'Hoy';
  if (n === 1) return 'Mañana';
  if (n > 1) return `En ${n} días`;
  if (n === -1) return 'Ayer';
  return `Hace ${Math.abs(n)} días`;
}

export function renderSpecialsList(container, state, { now = new Date() } = {}) {
  const sorted = [...state.specials].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  if (sorted.length === 0) {
    container.innerHTML = '<div class="empty-block">No hay fechas especiales agendadas.</div>';
    return;
  }

  container.innerHTML = `
    <ol class="timeline">
      ${sorted
        .map((sp) => {
          const n = daysUntil(sp.date, now);
          const [, , d] = sp.date.split('-');
          return `
          <li class="timeline-item ${n < 0 ? 'is-past' : ''} ${n >= 0 && n <= 7 ? 'is-soon' : ''}">
            <div class="timeline-date">
              <span class="timeline-day">${Number(d)}</span>
              <span class="timeline-month">${formatShortDate(sp.date).split(' ')[1]}</span>
            </div>
            <div class="timeline-body">
              <div class="timeline-top">
                <h3 class="card-title">${TYPE_EMOJI[sp.type] || '⭐'} ${escapeHtml(sp.title)}</h3>
                <span class="count-pill ${n >= 0 && n <= 7 ? 'is-warn' : ''}">${countdownLabel(n)}</span>
                ${sp.noClasses ? '<span class="count-pill is-danger">🚫 Sin clases</span>' : ''}
              </div>
              <p class="card-sub">${formatShortDate(sp.date)} · ${escapeHtml(sp.time)}${sp.location ? ` · ${escapeHtml(sp.location)}` : ''}${sp.course ? ` · ${escapeHtml(sp.course)}` : ''}</p>
              ${sp.notes ? `<p class="timeline-notes">${escapeHtml(sp.notes)}</p>` : ''}
            </div>
            <button type="button" class="icon-btn" data-delete-special="${sp.id}" aria-label="Eliminar ${escapeHtml(sp.title)}">🗑️</button>
          </li>`;
        })
        .join('')}
    </ol>
  `;
}
