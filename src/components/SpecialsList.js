/**
 * Componente: Lista de fechas especiales (muestras, entregas, evaluaciones).
 * @module components/SpecialsList
 */

import { escapeHtml, formatDateUy } from '../utils/dom.js';

export function renderSpecialsList(container, state) {
  container.innerHTML = '';

  const sorted = [...state.specials].sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    container.innerHTML =
      '<div class="empty-state">No hay fechas especiales agendadas todavía.</div>';
    return;
  }

  for (const sp of sorted) {
    const card = document.createElement('article');
    card.className = 'panel-card';
    card.innerHTML = `
      <div class="card-header-row">
        <div>
          <div class="special-date">⭐ ${formatDateUy(sp.date)} · ${escapeHtml(sp.time)}</div>
          <h3 class="card-title" style="margin-top: 4px;">${escapeHtml(sp.title)}</h3>
        </div>
        <button type="button" class="btn-icon" data-delete-special="${sp.id}" title="Eliminar fecha" aria-label="Eliminar fecha especial">🗑️</button>
      </div>
      <div class="card-badges">
        <span class="badge badge-programacion">${escapeHtml(sp.type)}</span>
        ${sp.course ? `<span class="badge badge-kits-pending">👥 ${escapeHtml(sp.course)}</span>` : ''}
        ${sp.location ? `<span class="badge badge-kits-pending">📍 ${escapeHtml(sp.location)}</span>` : ''}
      </div>
      ${sp.notes ? `<p class="special-notes">${escapeHtml(sp.notes)}</p>` : ''}
    `;
    container.appendChild(card);
  }
}
