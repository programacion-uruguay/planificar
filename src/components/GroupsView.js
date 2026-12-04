/**
 * Componente: Grupos y tarjetas compactas de estudiantes (foto, nombre y fecha de nacimiento; clic abre la ficha).
 * @module components/GroupsView
 */

import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';

function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatBirthDate(iso) {
  if (!iso) return '';
  const [y, m, d] = String(iso).split('-');
  if (y && m && d) return `${d}/${m}/${y}`;
  return iso;
}

function renderAvatar(student, group) {
  if (student.photo) {
    return `<img class="student-avatar-img" src="${escapeHtml(student.photo)}" alt="Foto de ${escapeHtml(student.name)}" />`;
  }
  return `<span class="student-avatar-fallback tone-${toneForName(group)}">${escapeHtml(getInitials(student.name))}</span>`;
}

export function renderGroupsView(container, state, options = {}) {
  const { filterYear = '', filterGroup = '', mode = 'admin' } = options;
  const isDocente = mode === 'docente';

  const allGroups = [
    ...new Set([
      ...(state.courses || []).map((c) => c.name),
      ...(state.students || []).map((st) => st.course).filter(Boolean)
    ])
  ];

  const groupNames = filterGroup ? allGroups.filter((g) => g === filterGroup) : allGroups;

  if (groupNames.length === 0) {
    container.innerHTML = isDocente
      ? '<div class="empty-block">No hay grupos o fichas cargadas todavía.</div>'
      : '<div class="empty-block">Crea una clase en la Semana o una ficha con "+ Nueva ficha" para empezar a gestionar tus grupos y estudiantes.</div>';
    return;
  }

  const cardsHtml = groupNames
    .map((group) => {
      const course = (state.courses || []).find((c) => c.name === group);
      const students = (state.students || []).filter((st) => {
        if (st.course !== group) return false;
        if (filterYear && st.year !== filterYear) return false;
        return true;
      });

      if (filterYear && !filterGroup && students.length === 0) {
        return '';
      }

      return `
      <article class="card group-card">
        <header class="card-head">
          <div>
            <h3 class="card-title"><span class="tone-dot tone-${toneForName(group)}"></span>${escapeHtml(group)}</h3>
            <p class="card-sub">${
              course
                ? `${escapeHtml(course.day)} ${course.start}–${course.end} · Asistencia: ${course.present}/${course.total}`
                : 'Grupo registrado'
            }</p>
          </div>
          <div class="group-head-actions">
            <span class="count-pill">${students.length} est.</span>
            ${
              !isDocente
                ? `<button type="button" class="btn btn-secondary btn-sm" data-new-student-group="${escapeHtml(group)}">＋ Ficha</button>`
                : ''
            }
          </div>
        </header>

        <ul class="student-list">
          ${
            students.length
              ? students
                  .map((st) => {
                    const bday = formatBirthDate(st.birthDate);
                    const actionAttr = isDocente
                      ? `data-view-student="${st.id}"`
                      : `data-edit-student="${st.id}"`;
                    return `
              <li class="student-mini-card">
                <button type="button" class="student-mini-trigger" ${actionAttr} aria-label="Ver ficha de ${escapeHtml(st.name)}">
                  ${renderAvatar(st, group)}
                  <div class="student-mini-info">
                    <strong class="student-mini-name">${escapeHtml(st.name)}</strong>
                    <span class="student-mini-bday">${
                      bday ? `🎂 ${escapeHtml(bday)}` : 'Sin fecha de nac.'
                    }</span>
                  </div>
                  <span class="student-mini-chevron" aria-hidden="true">›</span>
                </button>
                ${
                  !isDocente
                    ? `<button type="button" class="icon-btn sm" data-delete-student="${st.id}" aria-label="Quitar ${escapeHtml(st.name)}">✕</button>`
                    : ''
                }
              </li>`;
                  })
                  .join('')
              : '<li class="empty-line">Sin estudiantes cargados para este filtro.</li>'
          }
        </ul>

        ${
          !isDocente
            ? `<form class="inline-form" data-add-student-form="${escapeHtml(group)}">
                <input type="text" required placeholder="Agregar estudiante rápido..." aria-label="Nuevo estudiante para ${escapeHtml(group)}" />
                <button type="submit" class="btn btn-secondary">+</button>
              </form>`
            : ''
        }
      </article>`;
    })
    .filter(Boolean)
    .join('');

  container.innerHTML = cardsHtml
    ? `<div class="cards-grid-2">${cardsHtml}</div>`
    : '<div class="empty-block">No hay estudiantes registrados para el año y grupo seleccionados.</div>';
}
