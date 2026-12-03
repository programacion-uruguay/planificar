/**
 * Componente: Tablero de proyectos en columnas por estado (kanban).
 * @module components/ProjectsBoard
 */

import { PROJECT_STATUSES } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

export function renderProjectsBoard(container, state) {
  if (state.courses.length === 0) {
    container.innerHTML = '<div class="empty-block">Agrega una clase para seguir sus proyectos.</div>';
    return;
  }

  container.innerHTML = `
    <div class="board">
      ${PROJECT_STATUSES.map((st, idx) => {
        const items = state.courses.filter((c) => c.status === st.id);
        return `
          <section class="board-col" aria-label="${st.short}">
            <header class="board-col-head">
              <span>${st.emoji} ${st.short}</span>
              <span class="count-pill">${items.length}</span>
            </header>
            <div class="board-list">
              ${
                items.length
                  ? items
                      .map(
                        (c) => `
                <article class="board-card">
                  <button type="button" class="board-card-main" data-open-course="${c.id}">
                    <span class="board-card-title"><span class="tone-dot tone-${toneForName(c.name)}"></span>${escapeHtml(c.name)}</span>
                    <span class="board-card-project">${escapeHtml(c.project || 'Sin proyecto definido')}</span>
                    <span class="board-card-meta">${escapeHtml(c.day)} ${c.start}</span>
                    <span class="bar"><span class="bar-fill" style="width:${c.progress}%"></span></span>
                  </button>
                  <div class="board-card-actions">
                    <button type="button" class="icon-btn sm" data-move-status="${c.id}" data-dir="-1" ${idx === 0 ? 'disabled' : ''} aria-label="Mover a estado anterior">←</button>
                    <span class="board-card-pct">${c.progress}%</span>
                    <button type="button" class="icon-btn sm" data-move-status="${c.id}" data-dir="1" ${idx === PROJECT_STATUSES.length - 1 ? 'disabled' : ''} aria-label="Mover a estado siguiente">→</button>
                  </div>
                </article>`
                      )
                      .join('')
                  : '<div class="board-empty">—</div>'
              }
            </div>
          </section>`;
      }).join('')}
    </div>
  `;
}
