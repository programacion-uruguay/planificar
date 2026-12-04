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

const MAX_VISIBLE_LANES = 3;

function renderEventButton(c, { startHour, dateIso, plans, byCourseId, lane, lanes }) {
  const startM = toMinutes(c.start);
  const endM = Math.max(toMinutes(c.end), startM + 15);
  const top = (startM - startHour * 60) / 60;
  const height = (endM - startM) / 60;
  const compact = endM - startM < 50 ? 'is-compact' : '';
  const status = getStatusMeta(c.status);
  const kits = c.kits || [];
  const kitsPending = kits.filter((k) => !k.ready).length;
  const hasPlan = (plans || []).some(
    (p) => p.course === c.name && (!p.day || p.day === c.day) && (!p.date || p.date === dateIso)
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
      data-course-date="${dateIso}"
      title="${hasConflict ? escapeHtml(conflicts.join(' | ')) : ''}"
      style="top: calc(var(--hour-h) * ${top}); height: calc(var(--hour-h) * ${height} - 3px); left: calc(${(lane / lanes) * 100}% + 2px); width: calc(${100 / lanes}% - 6px);"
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
}

function renderDayEventsWithOverflow(dayCourses, { startHour, dateIso, plans, byCourseId }) {
  const laid = layoutDayEvents(dayCourses);
  const html = [];

  // Agrupar eventos que pertenecen a clusters con > MAX_VISIBLE_LANES
  let i = 0;
  while (i < laid.length) {
    const item = laid[i];
    if (item.lanes <= MAX_VISIBLE_LANES) {
      html.push(
        renderEventButton(item, {
          startHour,
          dateIso,
          plans,
          byCourseId,
          lane: item.lane,
          lanes: item.lanes
        })
      );
      i += 1;
      continue;
    }

    // Recoger todo el cluster superpuesto (eventos que se solapan con el rango del cluster)
    const cluster = [item];
    let clusterEnd = Math.max(toMinutes(item.end), toMinutes(item.start) + 15);
    let j = i + 1;
    while (j < laid.length && toMinutes(laid[j].start) < clusterEnd) {
      cluster.push(laid[j]);
      clusterEnd = Math.max(clusterEnd, toMinutes(laid[j].end));
      j += 1;
    }

    const visible = cluster.filter((c) => c.lane < MAX_VISIBLE_LANES - 1);
    const overflow = cluster.filter((c) => c.lane >= MAX_VISIBLE_LANES - 1);

    for (const ev of visible) {
      html.push(
        renderEventButton(ev, {
          startHour,
          dateIso,
          plans,
          byCourseId,
          lane: ev.lane,
          lanes: MAX_VISIBLE_LANES
        })
      );
    }

    if (overflow.length > 0) {
      const ovStart = Math.min(...overflow.map((c) => toMinutes(c.start)));
      const ovEnd = Math.max(...overflow.map((c) => Math.max(toMinutes(c.end), toMinutes(c.start) + 15)));
      const top = (ovStart - startHour * 60) / 60;
      const height = (ovEnd - ovStart) / 60;
      const ids = cluster.map((c) => c.id).join(',');
      const anyConflict = cluster.some((c) => (byCourseId.get(c.id) || []).length > 0);
      html.push(`
        <button type="button"
          class="cal-event cal-event-more ${anyConflict ? 'is-conflict' : ''}"
          data-open-cluster="${ids}"
          data-course-date="${dateIso}"
          style="top: calc(var(--hour-h) * ${top}); height: calc(var(--hour-h) * ${height} - 3px); left: calc(${((MAX_VISIBLE_LANES - 1) / MAX_VISIBLE_LANES) * 100}% + 2px); width: calc(${100 / MAX_VISIBLE_LANES}% - 6px);"
          aria-label="Ver ${cluster.length} clases simultáneas">
          <span class="ev-title">${anyConflict ? '⚠️ ' : ''}+${overflow.length} más</span>
          <span class="ev-meta">${cluster.length} clases en este horario</span>
          <span class="ev-foot"><span>Ver todas ›</span></span>
        </button>
      `);
    }

    i = j;
  }

  return html.join('');
}

  const columnsHtml = weekDays
    .map((wd) => {
      const slots = hours
        .map(
          (h) =>
            `<button type="button" class="cal-slot" data-slot-day="${wd.day}" data-slot-hour="${h}" aria-label="Agregar clase el ${wd.day} a las ${h}:00"></button>`
        )
        .join('');

      const dayCourses = visibleCourses.filter(
        (c) =>
          c.day === wd.day &&
          (!c.startDate || wd.iso >= c.startDate) &&
          (!c.endDate || wd.iso <= c.endDate)
      );
      const events = renderDayEventsWithOverflow(dayCourses, {
        startHour,
        dateIso: wd.iso,
        plans: state.plans,
        byCourseId
      });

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

/**
 * Vista por docente para un día específico: una columna por cada profesor (ideal cuando hay 7+ docentes simultáneos).
 */
export function renderTeacherDayGrid(
  container,
  state,
  { weekDays, activeDay, now = new Date(), filterRoom = '' }
) {
  const wd = weekDays.find((d) => d.day === activeDay) || weekDays[0];
  const dayCourses = (state.courses || []).filter(
    (c) =>
      c.day === wd.day &&
      (!c.startDate || wd.iso >= c.startDate) &&
      (!c.endDate || wd.iso <= c.endDate) &&
      (!filterRoom || (c.room || '') === filterRoom)
  );

  const teacherList = [
    ...new Set([
      ...(state.teachers || []),
      ...dayCourses.map((c) => c.substituteTeacher || c.teacher).filter(Boolean)
    ])
  ];
  const hasUnassigned = dayCourses.some((c) => !c.teacher && !c.substituteTeacher);
  const columns = hasUnassigned ? [...teacherList, ''] : teacherList;

  if (columns.length === 0) {
    container.innerHTML = '<div class="empty-block">No hay docentes registrados todavía.</div>';
    return;
  }

  const { byCourseId } = detectScheduleConflicts(state.courses || []);
  const { startHour, endHour } = computeHourRange(dayCourses);
  const hours = Array.from({ length: endHour - startHour }, (_, i) => startHour + i);
  const todayIso = toIsoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const headHtml = columns
    .map(
      (t) => `
      <div class="cal-dayhead cal-teacher-head">
        <span class="cal-dow">${t ? '👩‍🏫 Docente' : 'Sin asignar'}</span>
        <strong class="cal-teacher-name">${escapeHtml(t || 'Por asignar')}</strong>
      </div>`
    )
    .join('');

  const gutterHtml = hours
    .map((h) => `<div class="cal-hour-label"><span>${String(h).padStart(2, '0')}:00</span></div>`)
    .join('');

  const colsHtml = columns
    .map((teacher) => {
      const slots = hours
        .map(
          (h) =>
            `<button type="button" class="cal-slot" data-slot-day="${wd.day}" data-slot-hour="${h}" data-slot-teacher="${escapeHtml(teacher)}" aria-label="Agregar clase para ${escapeHtml(teacher || 'sin asignar')} el ${wd.day} a las ${h}:00"></button>`
        )
        .join('');

      const tCourses = dayCourses.filter((c) => (c.substituteTeacher || c.teacher || '') === teacher);
      const events = layoutDayEvents(tCourses)
        .map((c) =>
          renderEventButton(c, {
            startHour,
            dateIso: wd.iso,
            plans: state.plans,
            byCourseId,
            lane: c.lane,
            lanes: c.lanes
          })
        )
        .join('');

      const showNow = wd.iso === todayIso && nowMinutes >= startHour * 60 && nowMinutes <= endHour * 60;
      const nowLine = showNow
        ? `<div class="cal-now" style="top: calc(var(--hour-h) * ${(nowMinutes - startHour * 60) / 60});" aria-hidden="true"></div>`
        : '';

      return `<div class="cal-col">${slots}${events}${nowLine}</div>`;
    })
    .join('');

  container.innerHTML = `
    <div class="cal-teacher-scroll">
      <div class="cal cal-teacher" style="--teacher-cols: ${columns.length};">
        <div class="cal-row cal-head">
          <div class="cal-corner"></div>
          ${headHtml}
        </div>
        <div class="cal-row cal-body">
          <div class="cal-gutter">${gutterHtml}</div>
          ${colsHtml}
        </div>
      </div>
    </div>
  `;
}
