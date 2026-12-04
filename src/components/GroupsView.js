/**
 * Componente: Grupos y tarjetas compactas de estudiantes (horarios repetidos, subgrupos/equipos y clic para abrir ficha).
 * @module components/GroupsView
 */

import { DAY_SHORT } from '../config/constants.js';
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

function renderStudentMiniCard(st, group, isDocente) {
  const bday = formatBirthDate(st.birthDate);
  const actionAttr = isDocente ? `data-view-student="${st.id}"` : `data-edit-student="${st.id}"`;
  return `
    <li class="student-mini-card">
      <button type="button" class="student-mini-trigger" ${actionAttr} aria-label="Ver ficha de ${escapeHtml(st.name)}">
        ${renderAvatar(st, group)}
        <div class="student-mini-info">
          <strong class="student-mini-name">${escapeHtml(st.name)}</strong>
          <span class="student-mini-bday">${bday ? `🎂 ${escapeHtml(bday)}` : 'Sin fecha de nac.'}</span>
        </div>
        <span class="student-mini-chevron" aria-hidden="true">›</span>
      </button>
      ${
        !isDocente
          ? `<button type="button" class="icon-btn sm" data-delete-student="${st.id}" aria-label="Quitar ${escapeHtml(st.name)}">✕</button>`
          : ''
      }
    </li>`;
}

function renderStudentsGroupedBySubgroup(students, group, isDocente) {
  if (students.length === 0) {
    return '<ul class="student-list"><li class="empty-line">Sin estudiantes cargados para este filtro.</li></ul>';
  }

  const subgroups = [...new Set(students.map((st) => st.subgroup || '').filter(Boolean))];
  if (subgroups.length === 0) {
    return `<ul class="student-list">${students.map((st) => renderStudentMiniCard(st, group, isDocente)).join('')}</ul>`;
  }

  const order = [...subgroups, ''];
  return order
    .map((sub) => {
      const subset = students.filter((st) => (st.subgroup || '') === sub);
      if (subset.length === 0) return '';
      const label = sub || 'General';
      return `
        <div class="subgroup-section">
          <div class="subgroup-head">
            <span>${escapeHtml(label)}</span>
            <span class="subgroup-count">${subset.length}</span>
          </div>
          <ul class="student-list">
            ${subset.map((st) => renderStudentMiniCard(st, group, isDocente)).join('')}
          </ul>
        </div>`;
    })
    .filter(Boolean)
    .join('');
}

function formatGroupSchedules(courses) {
  if (!courses || courses.length === 0) return 'Grupo registrado';
  return courses
    .map((c) => {
      const shortDay = DAY_SHORT[c.day] || c.day;
      const sub = c.subgroup ? ` (${c.subgroup})` : '';
      return `${shortDay} ${c.start}–${c.end}${sub}`;
    })
    .join(' · ');
}

export function renderGroupsView(container, state, options = {}) {
  const { filterYear = '', filterGroup = '', mode = 'admin', activeTeacher = '' } = options;
  const isDocente = mode === 'docente';

  const courses = state.courses || [];
  const hasAssignedCourses =
    isDocente && activeTeacher && courses.some((c) => c.teacher === activeTeacher);

  const visibleCourses = courses.filter((c) => {
    if (!isDocente || !activeTeacher) return true;
    if (hasAssignedCourses) return c.teacher === activeTeacher || !c.teacher;
    return true;
  });

  const allGroups = [
    ...new Set([
      ...visibleCourses.map((c) => c.name),
      ...(isDocente && hasAssignedCourses ? [] : (state.students || []).map((st) => st.course).filter(Boolean)),
      ...(isDocente ? [] : (state.plans || []).map((p) => p.course).filter(Boolean))
    ])
  ];

  const groupNames = filterGroup ? allGroups.filter((g) => g === filterGroup) : allGroups;

  if (groupNames.length === 0) {
    container.innerHTML = isDocente
      ? '<div class="empty-block">No tienes grupos asignados todavía.</div>'
      : '<div class="empty-block">Crea una clase en la Semana o una ficha con "+ Nueva ficha" para empezar a gestionar tus grupos y estudiantes.</div>';
    return;
  }

  const cardsHtml = groupNames
    .map((group) => {
      const groupCourses = visibleCourses.filter((c) => c.name === group);
      const assignedTeachers = [...new Set(groupCourses.map((c) => c.teacher).filter(Boolean))];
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
            <p class="card-sub">${escapeHtml(formatGroupSchedules(groupCourses))}</p>
            ${
              !isDocente && assignedTeachers.length > 0
                ? `<div class="group-teachers-row">${assignedTeachers
                    .map((t) => `<span class="meta-pill">👩‍🏫 ${escapeHtml(t)}</span>`)
                    .join('')}</div>`
                : ''
            }
          </div>
          <div class="group-head-actions">
            <button type="button" class="btn btn-secondary btn-sm" data-assign-class-group="${escapeHtml(group)}" title="Asignar horario de clase a ${escapeHtml(group)}">＋ Clase</button>
            <button type="button" class="btn btn-secondary btn-sm" data-manage-teams-group="${escapeHtml(group)}" title="Repartir estudiantes en Equipo 1 y Equipo 2">👥 Equipos</button>
            <span class="count-pill">${students.length} est.</span>
            ${
              !isDocente
                ? `<button type="button" class="btn btn-secondary btn-sm" data-new-student-group="${escapeHtml(group)}">＋ Ficha</button>`
                : ''
            }
          </div>
        </header>

        ${renderStudentsGroupedBySubgroup(students, group, isDocente)}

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
