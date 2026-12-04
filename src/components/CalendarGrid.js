/**
 * Componente: Grilla semanal por horas (estilo Google Calendar).
 * Bloques de color por grupo, carriles para superposiciones, línea de "ahora"
 * y fila superior con fechas especiales de la semana.
 * @module components/CalendarGrid
 */

import { DAY_SHORT, getStatusMeta } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';
import {
  computeHourRange,
  detectScheduleConflicts,
  layoutDayEvents,
  toIsoDate,
  toMinutes
} from '../utils/time.js';

/**
 * @param {HTMLElement} container
 * @param {object} state
 * @param {{weekDays: {day:string,date:Date,iso:string}[], activeDay: string, now?: Date}} options
 */
export function renderCalendarGrid(
  container,
  state,
  {
    weekDays,
    activeDay,
    now = new Date(),
    mode = 'admin',
    activeTeacher = '',
    filterTeacher = '',
    filterRoom = ''
  }
) {
  const isDocente = mode === 'docente';
  const visibleCourses = (state.courses || []).filter((c) => {
    const effectiveTeacher = c.substituteTeacher || c.teacher;
    if (isDocente && activeTeacher) {
      return !c.teacher || c.teacher === activeTeacher || c.substituteTeacher === activeTeacher;
    }
    if (filterTeacher && effectiveTeacher !== filterTeacher && c.teacher !== filterTeacher) {
      return false;
    }
    if (filterRoom && (c.room || '') !== filterRoom) {
      return false;
    }
    return true;
  });
  const { byCourseId } = detectScheduleConflicts(state.courses || []);
  const { startHour, endHour } = computeHourRange(visibleCourses);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const todayIso = toIsoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const specialsByDate = new Map();
  for (const sp of state.specials) {
    if (!specialsByDate.has(sp.date)) specialsByDate.set(sp.date, []);
    specialsByDate.get(sp.date).push(sp);
  }
  const weekHasSpecials = weekDays.some((wd) => specialsByDate.has(wd.iso));

  const dayClass = (wd) => {
    const daySpecials = specialsByDate.get(wd.iso) || [];
    const hasNoClasses = daySpecials.some((sp) => sp.noClasses);
    return [
      wd.iso === todayIso ? 'is-today' : '',
      wd.day === activeDay ? 'is-active' : '',
      hasNoClasses ? 'is-noclasses' : ''
    ].join(' ');
  };

  const headHtml = weekDays
    .map(
      (wd) => `
      <div class="cal-dayhead ${dayClass(wd)}">
        <span class="cal-dow">${DAY_SHORT[wd.day]}</span>
        <span class="cal-dnum">${wd.date.getDate()}</span>
      </div>`
    )
    .join('');

  const alldayHtml = weekHasSpecials
    ? `<div class="cal-row cal-allday">
        <div class="cal-gutter-label">Fechas</div>
        ${weekDays
          .map(
            (wd) => `
          <div class="cal-allday-cell ${dayClass(wd)}">
            ${(specialsByDate.get(wd.iso) || [])
              .map(
                (sp) =>
                  `<button type="button" class="cal-chip ${sp.noClasses ? 'is-noclasses' : ''}" data-goto-specials title="${escapeHtml(sp.title)}">${sp.noClasses ? '🚫' : '⭐'} ${escapeHtml(sp.title)}</button>`
              )
              .join('')}
          </div>`
          )
          .join('')}
      </div>`
    : '';

  const gutterHtml = hours
    .map((h) => `<div class="cal-hour-label"><span>${String(h).padStart(2, '0')}:00</span></div>`)
    .join('');

  const columnsHtml = weekDays
    .map((wd) => {
      const slots = hours
        .map(
          (h) =>
            `<button type="button" class="cal-slot" data-slot-day="${wd.day}" data-slot-hour="${h}" aria-label="Agregar clase el ${wd.day} a las ${h}:00"></button>`
        )
        .join('');

      const events = layoutDayEvents(
        visibleCourses.filter(
          (c) =>
            c.day === wd.day &&
            (!c.startDate || wd.iso >= c.startDate) &&
            (!c.endDate || wd.iso <= c.endDate)
        )
      )
        .map((c) => {
          const startM = toMinutes(c.start);
          const endM = Math.max(toMinutes(c.end), startM + 15);
          const top = (startM - startHour * 60) / 60;
          const height = (endM - startM) / 60;
          const compact = endM - startM < 50 ? 'is-compact' : '';
          const status = getStatusMeta(c.status);
          const kits = c.kits || [];
          const kitsPending = kits.filter((k) => !k.ready).length;
          const hasPlan = (state.plans || []).some(
            (p) =>
              p.course === c.name &&
              (!p.day || p.day === c.day) &&
              (!p.date || p.date === wd.iso)
          );
          const conflicts = byCourseId.get(c.id) || [];
          const hasConflict = conflicts.length > 0;
          const titleLabel = c.subgroup ? `${c.name} · ${c.subgroup}` : c.name;
          const teacherLabel = c.substituteTeacher
            ? `🔄 ${c.substituteTeacher}`
            : c.teacher
              ? `👩‍🏫 ${c.teacher}`
              : '';
          return `
            <button type="button"
              class="cal-event tone-${toneForName(c.name)} ${compact} ${hasConflict ? 'is-conflict' : ''}"
              data-open-course="${c.id}"
              data-course-date="${wd.iso}"
              title="${hasConflict ? escapeHtml(conflicts.join(' | ')) : ''}"
              style="top: calc(var(--hour-h) * ${top}); height: calc(var(--hour-h) * ${height} - 3px); left: calc(${(c.lane / c.lanes) * 100}% + 2px); width: calc(${100 / c.lanes}% - 6px);"
              aria-label="${escapeHtml(titleLabel)}, ${c.start} a ${c.end}, ${escapeHtml(c.room)}">
              <span class="ev-title">${hasConflict ? '⚠️ ' : ''}${escapeHtml(titleLabel)}</span>
              <span class="ev-meta">${c.start}–${c.end}${c.room ? ` · ${escapeHtml(c.room)}` : ''}${teacherLabel ? ` · ${escapeHtml(teacherLabel)}` : ''}</span>
              <span class="ev-foot">
                <span title="${status.short}">${status.emoji}</span>
                <span title="Asistencia">👥 ${c.present}/${c.total}</span>
                ${hasPlan ? `<span title="Tiene planificación">📋</span>` : ''}
                ${kitsPending ? `<span title="Materiales pendientes">🧰 ${kitsPending}</span>` : ''}
              </span>
            </button>`;
        })
        .join('');

      const showNow = wd.iso === todayIso && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60;
      const nowLine = showNow
        ? `<div class="cal-now" style="top: calc(var(--hour-h) * ${(nowMinutes - startHour * 60) / 60});" aria-hidden="true"></div>`
        : '';

      return `<div class="cal-col ${dayClass(wd)}" data-day="${wd.day}">${slots}${events}${nowLine}</div>`;
    })
    .join('');

  container.innerHTML = `
    <div class="cal">
      <div class="cal-row cal-head">
        <div class="cal-corner"></div>
        ${headHtml}
      </div>
      ${alldayHtml}
      <div class="cal-row cal-body">
        <div class="cal-gutter">${gutterHtml}</div>
        ${columnsHtml}
      </div>
    </div>
  `;
}
