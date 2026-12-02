/**
 * Componente: Checklist de kits y materiales por curso.
 * @module components/KitsChecklist
 */

import { escapeHtml } from '../utils/dom.js';

export function renderKitsChecklist(container, state, { onlyPending = false } = {}) {
  container.innerHTML = '';

  if (state.courses.length === 0) {
    container.innerHTML =
      '<div class="empty-state">Agrega un curso para armar su checklist de kits y materiales.</div>';
    return;
  }

  for (const course of state.courses) {
    const kits = (course.kits || []).filter((k) => (!onlyPending ? true : !k.ready));
    const totalCount = (course.kits || []).length;
    const readyCount = (course.kits || []).filter((k) => k.ready).length;

    const card = document.createElement('article');
    card.className = 'panel-card';

    const itemsHtml =
      kits.length === 0
        ? `<li class="empty-state" style="padding: 12px;">${
            onlyPending ? '¡Todos los materiales están listos! ✅' : 'Sin materiales cargados aún.'
          }</li>`
        : kits
            .map(
              (k) => `
          <li class="kit-item ${k.ready ? 'checked' : ''}">
            <label>
              <input type="checkbox" ${k.ready ? 'checked' : ''} data-toggle-kit="${course.id}" data-kit-id="${k.id}" />
              <span>${escapeHtml(k.name)}</span>
            </label>
            <button type="button" class="btn-icon" data-remove-kit="${course.id}" data-kit-id="${k.id}" title="Quitar" aria-label="Quitar material">✕</button>
          </li>
        `
            )
            .join('');

    card.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3 class="card-title">${escapeHtml(course.name)}</h3>
          <div class="card-sub">${escapeHtml(course.day)} ${escapeHtml(course.start)} · ${escapeHtml(course.room)}</div>
        </div>
        <span class="badge ${
          readyCount === totalCount && totalCount > 0 ? 'badge-kits-ok' : 'badge-kits-pending'
        }">
          ${readyCount}/${totalCount} listos
        </span>
      </div>
      <ul class="kit-items">${itemsHtml}</ul>
      <form class="kit-add-form" data-add-kit-form="${course.id}">
        <input type="text" placeholder="Agregar componente (ej: Arduino, sensor, 3D)..." required />
        <button type="submit" class="btn btn-secondary">Agregar</button>
      </form>
    `;
    container.appendChild(card);
  }
}
