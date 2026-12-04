/**
 * Componente: Planificación de clases por docente y por día.
 * @module components/PlansView
 */

import { DAYS, getPlanStatusMeta } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

const REVIEW_META = {
  approved: { label: 'Visto bueno', emoji: '✅', cls: 'is-ok' },
  changes_requested: { label: 'Con observaciones', emoji: '💬', cls: 'is-warn' },
  pending: { label: 'Sin revisar', emoji: '⏳', cls: '' }
};

function renderPlanCard(p, { isDocente, activeTeacher }) {
  const st = getPlanStatusMeta(p.status);
  const statusCls = p.status === 'dictada' ? 'is-ok' : p.status === 'en_curso' ? 'is-warn' : '';
  const canEdit = !isDocente || !p.teacher || p.teacher === activeTeacher;
  const rev = REVIEW_META[p.adminReview] || REVIEW_META.pending;

  return `
  <article class="card">
    <header class="card-head">
      <div>
        <h3 class="card-title">
          ${p.course ? `<span class="tone-dot tone-${toneForName(p.course)}"></span>` : ''}
          ${escapeHtml(p.title)}
        </h3>
        <div class="plan-meta-row">
          ${p.teacher ? `<span class="plan-teacher-pill">👩‍🏫 ${escapeHtml(p.teacher)}</span>` : ''}
          ${p.course ? `<span class="card-sub">${escapeHtml(p.course)}</span>` : ''}
          ${p.date ? `<span class="card-sub">· ${escapeHtml(p.date)}</span>` : ''}
        </div>
      </div>
      <div class="row-actions">
        ${
          canEdit
            ? `<button type="button" class="count-pill ${statusCls} pill-btn" data-cycle-plan="${p.id}" title="Clic para cambiar estado">
                ${st.emoji} ${st.label}
              </button>`
            : `<span class="count-pill ${statusCls}">${st.emoji} ${st.label}</span>`
        }
        <span class="count-pill ${rev.cls}" title="Supervisión de Administración">${rev.emoji} ${rev.label}</span>
        ${
          !isDocente
            ? `<button type="button" class="icon-btn sm" data-delete-plan="${p.id}" aria-label="Eliminar planificación">🗑️</button>`
            : ''
        }
      </div>
    </header>
    <dl class="plan-dl">
      ${p.objectives ? `<div><dt>Objetivos</dt><dd>${escapeHtml(p.objectives)}</dd></div>` : ''}
      ${p.contents ? `<div><dt>Contenidos</dt><dd>${escapeHtml(p.contents)}</dd></div>` : ''}
      ${p.activities ? `<div><dt>Actividades</dt><dd>${escapeHtml(p.activities)}</dd></div>` : ''}
    </dl>
    ${
      p.adminFeedback
        ? `<div class="plan-feedback-box"><strong>💬 Devolución de Administración:</strong> ${escapeHtml(p.adminFeedback)}</div>`
        : ''
    }
    ${
      !isDocente
        ? `<form class="plan-review-bar" data-review-plan-form="${p.id}">
            <input type="text" value="${escapeHtml(p.adminFeedback || '')}" placeholder="Escribir devolución u observación..." aria-label="Devolución para ${escapeHtml(p.title)}" />
            <button type="button" class="btn btn-secondary btn-sm" data-approve-plan="${p.id}" title="Dar visto bueno">✅ Visto bueno</button>
            <button type="submit" class="btn btn-secondary btn-sm" title="Guardar observación">💬 Observar</button>
          </form>`
        : ''
    }
  </article>`;
}

export function renderPlansView(
  container,
  state,
  { filterCourse = '', filterTeacher = '', filterDay = '', mode = 'admin', activeTeacher = '' } = {}
) {
  const isDocente = mode === 'docente';
  const plans = (state.plans || []).filter((p) => {
    if (filterCourse && p.course !== filterCourse) return false;
    if (filterTeacher && p.teacher !== filterTeacher) return false;
    if (filterDay && p.day !== filterDay) return false;
    return true;
  });

  if (plans.length === 0) {
    container.innerHTML =
      '<div class="empty-block">No hay planificaciones para los filtros seleccionados.</div>';
    return;
  }

  const dayOrder = [...DAYS, ''];
  const sectionsHtml = dayOrder
    .map((day) => {
      const dayPlans = plans.filter((p) => (p.day || '') === day);
      if (dayPlans.length === 0) return '';
      const label = day || 'Sin día asignado';
      return `
      <section class="plans-day-group">
        <header class="plans-day-head">
          <h4>📅 ${escapeHtml(label)}</h4>
          <span class="count-pill">${dayPlans.length} plan.</span>
        </header>
        <div class="cards-grid-2">
          ${dayPlans.map((p) => renderPlanCard(p, { isDocente, activeTeacher })).join('')}
        </div>
      </section>`;
    })
    .filter(Boolean)
    .join('');

  container.innerHTML = `<div class="plans-days-stack">${sectionsHtml}</div>`;
}
