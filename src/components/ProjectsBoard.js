/**
 * Componente: Tablero de estado de proyectos y entregas.
 * @module components/ProjectsBoard
 */

import { PROJECT_STATUSES } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';

export function renderProjectsBoard(container, state) {
  container.innerHTML = '';

  if (state.courses.length === 0) {
    container.innerHTML =
      '<div class="empty-state">Agrega un curso para gestionar sus proyectos y entregas.</div>';
    return;
  }

  for (const course of state.courses) {
    const card = document.createElement('article');
    card.className = 'panel-card';

    const optionsHtml = PROJECT_STATUSES.map(
      (st) => `
      <button
        type="button"
        class="status-pill ${course.status === st.id ? 'selected' : ''}"
        data-set-status="${course.id}"
        data-status-val="${st.id}">
        ${st.label}
      </button>
    `
    ).join('');

    card.innerHTML = `
      <div class="card-header-row">
        <div>
          <h3 class="card-title">${escapeHtml(course.name)}</h3>
          <div class="card-sub">${escapeHtml(course.day)} ${escapeHtml(course.start)} · ${escapeHtml(course.room)}</div>
        </div>
        <span class="day-count">${course.progress}%</span>
      </div>
      <div><strong>Proyecto:</strong> ${escapeHtml(course.project || 'Sin título definido')}</div>
      <div class="status-options">${optionsHtml}</div>
    `;
    container.appendChild(card);
  }
}
