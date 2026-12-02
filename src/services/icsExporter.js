/**
 * Generador puro de archivos iCalendar (.ics) compatible con RFC 5545 y Google Calendar.
 * @module services/icsExporter
 */

import {
  DAY_TO_JS_INDEX,
  DAY_TO_RRULE,
  TIMEZONE,
  getStatusMeta
} from '../config/constants.js';

export function escapeIcsText(text) {
  return String(text ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function nextDateForWeekday(jsDayIndex, referenceDate = new Date()) {
  const diff = (jsDayIndex + 7 - referenceDate.getDay()) % 7;
  return new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + diff
  );
}

export function toIcsLocalDateTime(dateObj, timeStr) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const [hh = '08', mm = '00'] = String(timeStr || '08:00').split(':');
  return `${y}${m}${d}T${hh.padStart(2, '0')}${mm.padStart(2, '0')}00`;
}

export function generateIcsContent(state, referenceDate = new Date()) {
  const stamp = referenceDate.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Planificar//Agenda Docente Uruguay//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Planificar - Agenda Docente',
    `X-WR-TIMEZONE:${TIMEZONE}`
  ];

  for (const course of state.courses || []) {
    const targetDate = nextDateForWeekday(DAY_TO_JS_INDEX[course.day] ?? 1, referenceDate);
    const dtStart = toIcsLocalDateTime(targetDate, course.start);
    const dtEnd = toIcsLocalDateTime(targetDate, course.end);
    const rruleDay = DAY_TO_RRULE[course.day] || 'MO';
    const statusLabel = getStatusMeta(course.status).label;
    const kitsDesc = (course.kits || [])
      .map((k) => `${k.ready ? '[x]' : '[ ]'} ${k.name}`)
      .join('\n');

    const desc = [
      `Proyecto: ${course.project || 'Sin definir'}`,
      `Estado: ${statusLabel}`,
      `Asistencia: ${course.present}/${course.total} | Avance: ${course.progress}%`,
      kitsDesc ? `Kits:\n${kitsDesc}` : ''
    ]
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:planificar-course-${course.id}@programacion-uruguay`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${TIMEZONE}:${dtStart}`,
      `DTEND;TZID=${TIMEZONE}:${dtEnd}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${rruleDay}`,
      `SUMMARY:${escapeIcsText(course.name)}`,
      `LOCATION:${escapeIcsText(course.room)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'END:VEVENT'
    );
  }

  for (const sp of state.specials || []) {
    if (!sp.date) continue;
    const [y, m, d] = sp.date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dtStart = toIcsLocalDateTime(dateObj, sp.time || '14:00');
    const [hh, mm] = (sp.time || '14:00').split(':').map(Number);
    const endDateObj = new Date(y, m - 1, d, hh + 1, mm);
    const endTimeStr = `${String(endDateObj.getHours()).padStart(2, '0')}:${String(
      endDateObj.getMinutes()
    ).padStart(2, '0')}`;
    const dtEnd = toIcsLocalDateTime(endDateObj, endTimeStr);

    const desc = [`Tipo: ${sp.type}`, sp.course ? `Grupo: ${sp.course}` : '', sp.notes || '']
      .filter(Boolean)
      .join('\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:planificar-special-${sp.id}@programacion-uruguay`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=${TIMEZONE}:${dtStart}`,
      `DTEND;TZID=${TIMEZONE}:${dtEnd}`,
      `SUMMARY:${escapeIcsText('⭐ ' + sp.title)}`,
      `LOCATION:${escapeIcsText(sp.location || '')}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(state, filename = 'agenda-planificar.ics') {
  const content = generateIcsContent(state);
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
