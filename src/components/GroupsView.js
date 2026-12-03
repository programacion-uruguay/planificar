/**
 * Componente: Grupos y estudiantes (listado, notas y observaciones).
 * @module components/GroupsView
 */

import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

export function renderGroupsView(container, state) {
  const groupNames = [
    ...new Set([
      ...(state.courses || []).map((c) => c.name),
      ...(state.students || []).map((st) => st.course).filter(Boolean)
    ])
  ];

  if (groupNames.length === 0) {
    container.innerHTML =
      '<div class="empty-block">Crea una clase en la Semana para empezar a gestionar tus grupos y estudiantes.</div>';
    return;
  }

  container.innerHTML = `
    <div class="kits-grid">
      ${groupNames
        .map((group) => {
          const course = (state.courses || []).find((c) => c.name === group);
          const students = (state.students || []).filter((st) => st.course === group);
          return `
          <article class="card">
            <header class="card-head">
              <div>
                <h3 class="card-title"><span class="tone-dot tone-${toneForName(group)}"></span>${escapeHtml(group)}</h3>
                <p class="card-sub">${
                  course
                    ? `${escapeHtml(course.day)} ${course.start}–${course.end} · Asistencia: ${course.present}/${course.total}`
                    : 'Grupo registrado'
                }</p>
              </div>
              <span class="count-pill">${students.length} est.</span>
            </header>

            <ul class="student-list">
              ${
                students.length
                  ? students
                      .map(
                        (st) => `
                  <li class="student-row">
                    <div class="student-info">
                      <strong>${escapeHtml(st.name)}</strong>
                      <input type="text" class="student-notes-input"
                        value="${escapeHtml(st.notes)}"
                        placeholder="Observaciones..."
                        data-student-notes="${st.id}"
                        aria-label="Observaciones de ${escapeHtml(st.name)}" />
                    </div>
                    <input type="text" class="student-grade-input"
                      value="${escapeHtml(st.grade)}"
                      placeholder="Nota"
                      maxlength="8"
                      data-student-grade="${st.id}"
                      aria-label="Nota de ${escapeHtml(st.name)}" />
                    <button type="button" class="icon-btn sm" data-delete-student="${st.id}" aria-label="Quitar ${escapeHtml(st.name)}">✕</button>
                  </li>`
                      )
                      .join('')
                  : '<li class="empty-line">Sin estudiantes cargados en este grupo.</li>'
              }
            </ul>

            <form class="inline-form" data-add-student-form="${escapeHtml(group)}">
              <input type="text" required placeholder="Agregar estudiante..." aria-label="Nuevo estudiante para ${escapeHtml(group)}" />
              <button type="submit" class="btn btn-secondary">+</button>
            </form>
          </article>`;
        })
        .join('')}
    </div>
  `;
}
