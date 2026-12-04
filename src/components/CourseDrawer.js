/**
 * Componente: Panel lateral con el detalle de una clase.
 * Asistencia, avance, estado del proyecto y materiales en un solo lugar.
 * @module components/CourseDrawer
 */

import { PROJECT_STATUSES } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

export function renderCourseDrawer(container, course, { dateIso = '', plans = [] } = {}) {
  if (!course) {
    container.innerHTML = '';
    return;
  }

  const kits = course.kits || [];
  const ready = kits.filter((k) => k.ready).length;
  const attendancePct = course.total ? Math.round((course.present / course.total) * 100) : 0;
  const matchingPlans = (plans || []).filter(
    (p) =>
      p.course === course.name &&
      (!p.day || p.day === course.day) &&
      (!dateIso || !p.date || p.date === dateIso)
  );
  const dateLabel = dateIso ? ` (${dateIso.split('-').reverse().join('/')})` : '';

  container.innerHTML = `
    <header class="drawer-head">
      <div class="drawer-title-wrap">
        <span class="tone-dot tone-${toneForName(course.name)}" aria-hidden="true"></span>
        <div>
          <h2 class="drawer-title">${escapeHtml(course.name)}${course.subgroup ? ` · ${escapeHtml(course.subgroup)}` : ''}</h2>
          <p class="drawer-sub">${escapeHtml(course.day)}${escapeHtml(dateLabel)} · ${course.start}–${course.end}${course.room ? ` · ${escapeHtml(course.room)}` : ''}${course.teacher ? ` · 👩‍🏫 ${escapeHtml(course.teacher)}` : ''}${course.substituteTeacher ? ` · 🔄 Suplente: ${escapeHtml(course.substituteTeacher)}` : ''}</p>
        </div>
      </div>
      <button type="button" class="icon-btn" data-close-drawer aria-label="Cerrar">✕</button>
    </header>

    <div class="drawer-body">
      <section class="drawer-section drawer-plan-box">
        <div class="drawer-plan-head">
          <h3 class="section-title" style="margin:0;">📋 Planificación de este día</h3>
          <button type="button" class="btn btn-primary btn-sm" data-plan-for-course="${course.id}" data-plan-date="${escapeHtml(dateIso)}">
            ＋ Ingresar planificación
          </button>
        </div>
        ${
          matchingPlans.length
            ? `<ul class="drawer-plan-list">
                ${matchingPlans
                  .map(
                    (p) => `
                  <li class="drawer-plan-item">
                    <strong>${escapeHtml(p.title)}</strong>
                    ${p.objectives ? `<span>${escapeHtml(p.objectives)}</span>` : ''}
                  </li>`
                  )
                  .join('')}
              </ul>`
            : '<p class="empty-line">Todavía no hay planificación cargada para este día.</p>'
        }
      </section>

      ${course.project ? `<p class="drawer-project"><span>Proyecto</span>${escapeHtml(course.project)}</p>` : ''}

      <section class="drawer-section">
        <div class="metric-grid">
          <div class="metric">
            <span class="metric-label">Asistencia</span>
            <div class="metric-row">
              <button type="button" class="step-btn" data-att-dec="${course.id}" aria-label="Restar presente">−</button>
              <strong class="metric-value">${course.present}<small>/${course.total}</small></strong>
              <button type="button" class="step-btn" data-att-inc="${course.id}" aria-label="Sumar presente">+</button>
            </div>
            <span class="metric-hint">${attendancePct}% presentes</span>
          </div>
          <div class="metric">
            <span class="metric-label">Avance</span>
            <div class="metric-row">
              <button type="button" class="step-btn" data-prog-dec="${course.id}" aria-label="Bajar avance">−</button>
              <strong class="metric-value">${course.progress}<small>%</small></strong>
              <button type="button" class="step-btn" data-prog-inc="${course.id}" aria-label="Subir avance">+</button>
            </div>
            <div class="bar" role="progressbar" aria-valuenow="${course.progress}" aria-valuemin="0" aria-valuemax="100">
              <div class="bar-fill" style="width:${course.progress}%"></div>
            </div>
          </div>
        </div>
      </section>

      <section class="drawer-section">
        <h3 class="section-title">Estado del proyecto</h3>
        <div class="segmented" role="radiogroup" aria-label="Estado del proyecto">
          ${PROJECT_STATUSES.map(
            (st) => `
            <button type="button" role="radio" aria-checked="${course.status === st.id}"
              class="segment ${course.status === st.id ? 'is-selected' : ''}"
              data-set-status="${course.id}" data-status-val="${st.id}">
              <span>${st.emoji}</span>${st.short}
            </button>`
          ).join('')}
        </div>
      </section>

      <section class="drawer-section">
        <div class="section-title-row">
          <h3 class="section-title">Materiales</h3>
          <span class="count-pill ${kits.length && ready === kits.length ? 'is-ok' : ''}">${ready}/${kits.length} listos</span>
        </div>
        <ul class="check-list">
          ${
            kits.length
              ? kits
                  .map(
                    (k) => `
              <li class="check-item ${k.ready ? 'is-done' : ''}">
                <label>
                  <input type="checkbox" ${k.ready ? 'checked' : ''} data-toggle-kit="${course.id}" data-kit-id="${k.id}" />
                  <span>${escapeHtml(k.name)}</span>
                </label>
                <button type="button" class="icon-btn sm" data-remove-kit="${course.id}" data-kit-id="${k.id}" aria-label="Quitar ${escapeHtml(k.name)}">✕</button>
              </li>`
                  )
                  .join('')
              : '<li class="empty-line">Todavía no hay materiales para esta clase.</li>'
          }
        </ul>
        <form class="inline-form" data-add-kit-form="${course.id}">
          <input type="text" required placeholder="Agregar material (ej: 10 Micro:bit)" aria-label="Nuevo material" />
          <button type="submit" class="btn btn-secondary">Agregar</button>
        </form>
      </section>
    </div>

    <footer class="drawer-foot">
      <button type="button" class="btn btn-ghost danger" data-delete-course="${course.id}">Eliminar clase</button>
      <button type="button" class="btn btn-secondary" data-edit-course="${course.id}">Editar datos</button>
    </footer>
  `;
}
