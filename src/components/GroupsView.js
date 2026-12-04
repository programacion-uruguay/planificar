/**
 * Componente: Grupos y fichas de estudiantes (modo Administrativo y modo Docente).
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

function renderAvatar(student, group) {
  if (student.photo) {
    return `<img class="student-avatar-img" src="${escapeHtml(student.photo)}" alt="Foto de ${escapeHtml(student.name)}" />`;
  }
  return `<span class="student-avatar-fallback tone-${toneForName(group)}">${escapeHtml(getInitials(student.name))}</span>`;
}

function renderHistoryBlock(history) {
  if (!Array.isArray(history) || history.length === 0) return '';
  return `
    <div class="student-history-table" role="region" aria-label="Historial del estudiante">
      ${history
        .map(
          (entry) => `
        <div class="student-history-row">
          <div class="student-history-date">${escapeHtml(entry.date || '—')}</div>
          <div class="student-history-text">${escapeHtml(entry.text || '')}</div>
        </div>`
        )
        .join('')}
    </div>`;
}

function renderTeacherNotesBlock(student, isDocente) {
  const notes = Array.isArray(student.teacherNotes) ? student.teacherNotes : [];
  if (!isDocente && notes.length === 0) return '';
  return `
    <div class="teacher-notes-box">
      <div class="teacher-notes-title">Notas del docente</div>
      ${
        notes.length
          ? `<div class="teacher-notes-list">
              ${notes
                .map(
                  (n) => `
                <div class="teacher-note-item">
                  <span class="teacher-note-meta">${escapeHtml(n.date || '')}${n.author ? ` · ${escapeHtml(n.author)}` : ''}</span>
                  <span class="teacher-note-text">${escapeHtml(n.text)}</span>
                  ${
                    !isDocente
                      ? `<button type="button" class="icon-btn sm" data-delete-teacher-note="${student.id}" data-note-id="${n.id}" aria-label="Quitar nota">✕</button>`
                      : ''
                  }
                </div>`
                )
                .join('')}
            </div>`
          : ''
      }
      <form class="teacher-note-form" data-add-teacher-note="${student.id}">
        <input type="text" required placeholder="Dejar una nota del docente..." aria-label="Dejar nota para ${escapeHtml(student.name)}" />
        <button type="submit" class="btn btn-secondary btn-sm">Guardar nota</button>
      </form>
    </div>`;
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
                  .map(
                    (st) => `
              <li class="student-ficha">
                <div class="student-ficha-head">
                  ${
                    isDocente
                      ? `<div class="student-avatar-btn">${renderAvatar(st, group)}</div>`
                      : `<button type="button" class="student-avatar-btn" data-edit-student="${st.id}" aria-label="Abrir ficha de ${escapeHtml(st.name)}">${renderAvatar(st, group)}</button>`
                  }
                  <div class="student-ficha-main">
                    <div class="student-ficha-title-row">
                      ${
                        isDocente
                          ? `<span class="student-name-btn" style="cursor:default;text-decoration:underline;">${escapeHtml(st.name)}</span>`
                          : `<button type="button" class="student-name-btn" data-edit-student="${st.id}">${escapeHtml(st.name)}</button>`
                      }
                      <div class="student-meta-pills">
                        ${st.year ? `<span class="meta-pill">${escapeHtml(st.year)}</span>` : ''}
                        ${st.course ? `<span class="meta-pill meta-pill-group">${escapeHtml(st.course)}</span>` : ''}
                        ${isDocente && st.grade ? `<span class="meta-pill">${escapeHtml(st.grade)}</span>` : ''}
                      </div>
                    </div>
                    ${
                      isDocente
                        ? st.notes
                          ? `<p class="student-notes-input" style="margin:0;">${escapeHtml(st.notes)}</p>`
                          : ''
                        : `<input type="text" class="student-notes-input"
                            value="${escapeHtml(st.notes)}"
                            placeholder="Resumen breve u observaciones rápidas..."
                            data-student-notes="${st.id}"
                            aria-label="Observaciones de ${escapeHtml(st.name)}" />`
                    }
                  </div>
                  ${
                    !isDocente
                      ? `<div class="student-ficha-actions">
                          <input type="text" class="student-grade-input"
                            value="${escapeHtml(st.grade)}"
                            placeholder="Nota"
                            maxlength="16"
                            data-student-grade="${st.id}"
                            aria-label="Nota de ${escapeHtml(st.name)}" />
                          <button type="button" class="btn btn-ghost btn-sm" data-edit-student="${st.id}" title="Ver / editar ficha completa">📄 Ficha</button>
                          <button type="button" class="icon-btn sm" data-delete-student="${st.id}" aria-label="Quitar ${escapeHtml(st.name)}">✕</button>
                        </div>`
                      : ''
                  }
                </div>
                ${renderHistoryBlock(st.history)}
                ${renderTeacherNotesBlock(st, isDocente)}
              </li>`
                  )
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
    ? `<div class="groups-stack">${cardsHtml}</div>`
    : '<div class="empty-block">No hay estudiantes registrados para el año y grupo seleccionados.</div>';
}
