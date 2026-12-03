/**
 * Componente: Planificación de clases y unidades didácticas.
 * @module components/PlansView
 */

import { getPlanStatusMeta } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

export function renderPlansView(container, state, { filterCourse = '' } = {}) {
  const plans = (state.plans || []).filter((p) =>
    filterCourse ? p.course === filterCourse : true
  );

  if (plans.length === 0) {
    container.innerHTML =
      '<div class="empty-block">No hay planificaciones registradas todavía. Crea tu primera unidad didáctica.</div>';
    return;
  }

  container.innerHTML = `
    <div class="cards-grid-2">
      ${plans
        .map((p) => {
          const st = getPlanStatusMeta(p.status);
          const statusCls = p.status === 'dictada' ? 'is-ok' : p.status === 'en_curso' ? 'is-warn' : '';
          return `
          <article class="card">
            <header class="card-head">
              <div>
                <h3 class="card-title">
                  ${p.course ? `<span class="tone-dot tone-${toneForName(p.course)}"></span>` : ''}
                  ${escapeHtml(p.title)}
                </h3>
                ${p.course ? `<p class="card-sub">${escapeHtml(p.course)}</p>` : ''}
              </div>
              <div class="row-actions">
                <button type="button" class="count-pill ${statusCls} pill-btn" data-cycle-plan="${p.id}" title="Clic para cambiar estado">
                  ${st.emoji} ${st.label}
                </button>
                <button type="button" class="icon-btn sm" data-delete-plan="${p.id}" aria-label="Eliminar planificación">🗑️</button>
              </div>
            </header>
            <dl class="plan-dl">
              ${p.objectives ? `<div><dt>Objetivos</dt><dd>${escapeHtml(p.objectives)}</dd></div>` : ''}
              ${p.contents ? `<div><dt>Contenidos</dt><dd>${escapeHtml(p.contents)}</dd></div>` : ''}
              ${p.activities ? `<div><dt>Actividades</dt><dd>${escapeHtml(p.activities)}</dd></div>` : ''}
            </dl>
          </article>`;
        })
        .join('')}
    </div>
  `;
}
