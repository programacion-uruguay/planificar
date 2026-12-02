/**
 * Componente: Grilla semanal de Lunes a Viernes.
 * @module components/WeekSchedule
 */

import { DAYS, getStatusMeta } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';

export function renderWeekSchedule(container, state) {
  container.innerHTML = '';

  for (const day of DAYS) {
    const dayCourses = state.courses
      .filter((c) => c.day === day)
      .sort((a, b) => a.start.localeCompare(b.start));

    const col = document.createElement('div');
    col.className = 'day-column';

    const header = document.createElement('div');
    header.className = 'day-header';
    header.innerHTML = `
      <span class="day-title">${day}</span>
      <span class="day-count">${dayCourses.length}</span>
    `;
    col.appendChild(header);

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'day-cards';

    if (dayCourses.length === 0) {
      cardsWrap.innerHTML = '<div class="empty-state">Sin clases asignadas</div>';
    } else {
      for (const course of dayCourses) {
        const statusMeta = getStatusMeta(course.status);
        const kits = course.kits || [];
        const readyCount = kits.filter((k) => k.ready).length;
        const kitsOk = kits.length > 0 && readyCount === kits.length;

        const card = document.createElement('article');
        card.className = 'course-card';
        card.innerHTML = `
          <div class="course-top">
            <div>
              <div class="course-time">${escapeHtml(course.start)} – ${escapeHtml(course.end)}</div>
              <h3 class="course-name">${escapeHtml(course.name)}</h3>
              <div class="course-room">📍 ${escapeHtml(course.room)}</div>
            </div>
            <div class="course-actions">
              <button type="button" class="btn-icon" data-edit-course="${course.id}" title="Editar curso" aria-label="Editar ${escapeHtml(course.name)}">✏️</button>
              <button type="button" class="btn-icon" data-delete-course="${course.id}" title="Eliminar curso" aria-label="Eliminar ${escapeHtml(course.name)}">🗑️</button>
            </div>
          </div>

          <div class="attendance-row">
            <span>👥 Asistencia</span>
            <div class="stepper">
              <button type="button" data-att-dec="${course.id}" aria-label="Restar presente">−</button>
              <strong>${course.present}/${course.total}</strong>
              <button type="button" data-att-inc="${course.id}" aria-label="Sumar presente">+</button>
            </div>
          </div>

          <div class="progress-block">
            <div class="progress-meta">
              <span>Avance</span>
              <div class="stepper">
                <button type="button" data-prog-dec="${course.id}" aria-label="Bajar avance">−</button>
                <strong>${course.progress}%</strong>
                <button type="button" data-prog-inc="${course.id}" aria-label="Subir avance">+</button>
              </div>
            </div>
            <div class="progress-track" role="progressbar" aria-valuenow="${course.progress}" aria-valuemin="0" aria-valuemax="100">
              <div class="progress-fill" style="width: ${course.progress}%"></div>
            </div>
          </div>

          <div class="card-badges">
            <button type="button" class="badge ${statusMeta.badgeClass} status-cycle-btn" data-cycle-status="${course.id}" title="Clic para cambiar estado">
              ${statusMeta.label}
            </button>
            <span class="badge ${kitsOk ? 'badge-kits-ok' : 'badge-kits-pending'}">
              🧰 ${readyCount}/${kits.length} kits
            </span>
          </div>
        `;
        cardsWrap.appendChild(card);
      }
    }

    col.appendChild(cardsWrap);
    container.appendChild(col);
  }
}
