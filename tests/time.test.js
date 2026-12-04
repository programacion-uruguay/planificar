import test from 'node:test';
import assert from 'node:assert/strict';
import { computeHourRange, daysUntil, getWeekDays, layoutDayEvents, toMinutes } from '../src/utils/time.js';
import { toneForName } from '../src/utils/color.js';

test('toMinutes convierte HH:MM a minutos', () => {
  assert.equal(toMinutes('00:00'), 0);
  assert.equal(toMinutes('13:30'), 810);
  assert.equal(toMinutes(''), 0);
});

test('getWeekDays devuelve Lun–Vie y salta el fin de semana a la semana siguiente', () => {
  const wed = getWeekDays(new Date(2026, 11, 2)); // miércoles 2 dic 2026
  assert.deepEqual(wed.map((d) => d.iso), ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04']);

  const sat = getWeekDays(new Date(2026, 11, 5)); // sábado
  assert.equal(sat[0].iso, '2026-12-07');

  const prev = getWeekDays(new Date(2026, 11, 2), -1);
  assert.equal(prev[0].iso, '2026-11-23');
});

test('computeHourRange se expande según las clases', () => {
  assert.deepEqual(computeHourRange([]), { startHour: 8, endHour: 17 });
  assert.deepEqual(computeHourRange([{ start: '07:15', end: '18:30' }]), { startHour: 7, endHour: 19 });
});

test('layoutDayEvents asigna carriles a clases superpuestas', () => {
  const out = layoutDayEvents([
    { id: 'a', start: '12:00', end: '13:00' },
    { id: 'b', start: '12:30', end: '14:00' },
    { id: 'c', start: '15:00', end: '16:30' }
  ]);
  const byId = Object.fromEntries(out.map((e) => [e.id, e]));
  assert.equal(byId.a.lanes, 2);
  assert.equal(byId.b.lanes, 2);
  assert.notEqual(byId.a.lane, byId.b.lane);
  assert.equal(byId.c.lanes, 1);
  assert.equal(byId.c.lane, 0);
});

test('clases consecutivas no se consideran superpuestas', () => {
  const out = layoutDayEvents([
    { id: 'a', start: '12:00', end: '13:00' },
    { id: 'b', start: '13:00', end: '15:00' }
  ]);
  assert.ok(out.every((e) => e.lanes === 1 && e.lane === 0));
});

test('daysUntil calcula días restantes', () => {
  const ref = new Date(2026, 11, 2, 18, 0);
  assert.equal(daysUntil('2026-12-02', ref), 0);
  assert.equal(daysUntil('2026-12-11', ref), 9);
  assert.equal(daysUntil('2026-11-30', ref), -2);
});

test('toneForName es estable y está en rango', () => {
  assert.equal(toneForName('2do A'), toneForName('2do A'));
  for (const name of ['5 años B', '2do A', '2do B', 'Club']) {
    const t = toneForName(name);
    assert.ok(t >= 0 && t < 8);
  }
});

test('setTonePalette da colores distintos a los primeros 8 grupos', async () => {
  const { setTonePalette } = await import('../src/utils/color.js');
  const names = ['5 años B', '2do A', '2do B', 'Micro:bit 5to', 'Arduino 6to', 'LEGO 3ero', 'Club'];
  setTonePalette(names.map((name) => ({ name })));
  const tones = names.map((n) => toneForName(n));
  assert.equal(new Set(tones).size, names.length);
});

test('detectScheduleConflicts detecta choques de docente (incluyendo suplente) y de aula', async () => {
  const { detectScheduleConflicts } = await import('../src/utils/time.js');
  const { byCourseId, conflicts } = detectScheduleConflicts([
    { id: 'c1', name: '2do A', day: 'Lunes', start: '13:00', end: '15:00', room: 'Lab 1', teacher: 'Prof. Laura' },
    { id: 'c2', name: '2do B', day: 'Lunes', start: '14:00', end: '15:30', room: 'Lab 1', teacher: 'Prof. Ana' },
    { id: 'c3', name: '5to', day: 'Lunes', start: '14:30', end: '16:00', room: 'Por definir', teacher: 'Prof. Laura' },
    { id: 'c4', name: '6to', day: 'Martes', start: '10:00', end: '11:00', room: 'Lab 1', teacher: 'Prof. Laura' }
  ]);

  assert.equal(conflicts.length, 2);
  assert.ok(byCourseId.get('c1').some((m) => m.includes('Choque aula')));
  assert.ok(byCourseId.get('c1').some((m) => m.includes('Choque docente')));
  assert.ok(byCourseId.get('c2').some((m) => m.includes('Choque aula')));
  assert.ok(byCourseId.get('c3').some((m) => m.includes('Choque docente')));
  assert.equal(byCourseId.has('c4'), false);
});
