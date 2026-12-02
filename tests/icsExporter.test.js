import test from 'node:test';
import assert from 'node:assert/strict';
import { escapeIcsText, generateIcsContent } from '../src/services/icsExporter.js';

test('escapeIcsText escapa caracteres especiales RFC 5545', () => {
  assert.equal(escapeIcsText('Aula 1; Lab, Norte\nPiso 2'), 'Aula 1\\; Lab\\, Norte\\nPiso 2');
});

test('generateIcsContent genera calendario válido con clases recurrentes y fechas especiales', () => {
  const state = {
    courses: [
      {
        id: 'c1',
        name: 'Micro:bit 4to',
        day: 'Lunes',
        start: '08:30',
        end: '10:00',
        room: 'Lab 1',
        project: 'Semáforo',
        present: 18,
        total: 20,
        progress: 60,
        status: 'programacion',
        kits: [{ id: 'k1', name: 'Placas Micro:bit', ready: true }]
      }
    ],
    specials: [
      {
        id: 's1',
        title: 'Muestra Anual',
        type: 'Muestra anual',
        course: 'Todos',
        date: '2026-12-11',
        time: '15:00',
        location: 'Salón de Actos',
        notes: 'Traer cables'
      }
    ]
  };

  const ics = generateIcsContent(state, new Date('2026-12-02T12:00:00Z'));

  assert.match(ics, /BEGIN:VCALENDAR/);
  assert.match(ics, /X-WR-TIMEZONE:America\/Montevideo/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=MO/);
  assert.match(ics, /SUMMARY:Micro:bit 4to/);
  assert.match(ics, /SUMMARY:⭐ Muestra Anual/);
  assert.match(ics, /END:VCALENDAR/);
});
