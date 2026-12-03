/**
 * Utilidades puras de tiempo, semana y distribución de eventos en la grilla.
 * Sin dependencias del DOM: se pueden testear en Node.js.
 * @module utils/time
 */

import { CALENDAR, DAYS } from '../config/constants.js';

/** "13:30" → 810 */
export function toMinutes(time) {
  const [h, m] = String(time || '0:0').split(':').map(Number);
  return (Number.isFinite(h) ? h : 0) * 60 + (Number.isFinite(m) ? m : 0);
}

/** Fecha local → "YYYY-MM-DD" (sin desfase UTC). */
export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Devuelve las 5 fechas (Lun–Vie) de la semana de referencia.
 * Sábado y domingo saltan a la semana siguiente.
 * @param {Date} ref
 * @param {number} offsetWeeks
 * @returns {{day: string, date: Date, iso: string}[]}
 */
export function getWeekDays(ref = new Date(), offsetWeeks = 0) {
  const base = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  const dow = base.getDay(); // 0 = domingo
  const diffToMonday = dow === 0 ? 1 : dow === 6 ? 2 : 1 - dow;
  const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() + diffToMonday + offsetWeeks * 7);
  return DAYS.map((day, i) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return { day, date, iso: toIsoDate(date) };
  });
}

const MONTHS_SHORT = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "30 nov – 4 dic 2026" */
export function formatWeekLabel(weekDays) {
  const first = weekDays[0].date;
  const last = weekDays[weekDays.length - 1].date;
  const left = `${first.getDate()} ${MONTHS_SHORT[first.getMonth()]}`;
  const right = `${last.getDate()} ${MONTHS_SHORT[last.getMonth()]} ${last.getFullYear()}`;
  return `${left} – ${right}`;
}

export function formatShortDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[m - 1]} ${y}`;
}

/** Días completos entre hoy y la fecha ISO (negativo si ya pasó). */
export function daysUntil(iso, ref = new Date()) {
  const [y, m, d] = iso.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const today = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate());
  return Math.round((target - today) / 86400000);
}

/**
 * Calcula el rango de horas visible a partir de las clases.
 * @returns {{startHour: number, endHour: number}}
 */
export function computeHourRange(courses) {
  let startHour = CALENDAR.minStartHour;
  let endHour = CALENDAR.minEndHour;
  for (const c of courses) {
    startHour = Math.min(startHour, Math.floor(toMinutes(c.start) / 60));
    endHour = Math.max(endHour, Math.ceil(toMinutes(c.end) / 60));
  }
  return { startHour: Math.max(0, startHour), endHour: Math.min(24, Math.max(endHour, startHour + 1)) };
}

/**
 * Distribuye eventos superpuestos en carriles (como Google Calendar).
 * @param {{start: string, end: string}[]} events
 * @returns {Array<object & {lane: number, lanes: number}>}
 */
export function layoutDayEvents(events) {
  const sorted = [...events].sort(
    (a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(b.end) - toMinutes(a.end)
  );
  const result = [];
  let cluster = [];
  let laneEnds = [];
  let clusterEnd = -1;

  const flush = () => {
    const lanes = laneEnds.length || 1;
    cluster.forEach((item) => result.push({ ...item, lanes }));
    cluster = [];
    laneEnds = [];
  };

  for (const ev of sorted) {
    const s = toMinutes(ev.start);
    const e = Math.max(toMinutes(ev.end), s + 15);
    if (cluster.length && s >= clusterEnd) flush();

    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(e);
    } else {
      laneEnds[lane] = e;
    }
    cluster.push({ ...ev, lane });
    clusterEnd = Math.max(cluster.length === 1 ? e : clusterEnd, e);
  }
  if (cluster.length) flush();
  return result;
}
