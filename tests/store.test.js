import test from 'node:test';
import assert from 'node:assert/strict';
import { createStore, migrateState } from '../src/state/store.js';
import { SCHEMA_VERSION } from '../src/config/constants.js';

function createMemoryStorage() {
  const map = new Map();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, String(v))
  };
}

test('migrateState normaliza datos incompletos y asigna schemaVersion', () => {
  const migrated = migrateState({
    courses: [{ name: 'Robotica 1', present: -4, total: 0, progress: 180, status: 'invalido' }],
    specials: [{ title: 'Feria', date: '2026-12-15' }]
  });

  assert.equal(migrated.schemaVersion, SCHEMA_VERSION);
  assert.equal(migrated.courses.length, 1);
  assert.equal(migrated.courses[0].present, 0);
  assert.equal(migrated.courses[0].total, 1);
  assert.equal(migrated.courses[0].progress, 100);
  assert.equal(migrated.courses[0].status, 'armado');
  assert.equal(migrated.specials[0].title, 'Feria');
});

test('store permite crear cursos, ajustar asistencia, cambiar estado y exportar/importar JSON', () => {
  const storage = createMemoryStorage();
  const store = createStore(storage);

  store.clearAll();
  assert.equal(store.getState().courses.length, 0);

  const created = store.addCourse({
    name: 'Micro:bit 6to',
    day: 'Lunes',
    start: '09:00',
    end: '10:30',
    room: 'Lab 2',
    project: 'Riego automático',
    present: 15,
    total: 16,
    progress: 50,
    status: 'armado'
  });

  store.adjustAttendance(created.id, 5);
  assert.equal(store.getState().courses[0].present, 16);

  store.cycleProjectStatus(created.id);
  assert.equal(store.getState().courses[0].status, 'programacion');

  store.addKit(created.id, 'Sensor de humedad');
  const kitId = store.getState().courses[0].kits[0].id;
  store.toggleKit(created.id, kitId);
  assert.equal(store.getState().courses[0].kits[0].ready, true);

  const backup = store.exportJson();
  store.clearAll();
  assert.equal(store.getState().courses.length, 0);

  store.importJson(backup);
  assert.equal(store.getState().courses.length, 1);
  assert.equal(store.getState().courses[0].name, 'Micro:bit 6to');
});

test('store soporta planificaciones, estudiantes y recursos educativos (schema v2)', () => {
  const storage = createMemoryStorage();
  const store = createStore(storage);
  store.clearAll();

  const plan = store.addPlan({
    title: 'Unidad Sensores',
    course: 'Micro:bit 5to',
    objectives: 'Leer temperatura',
    status: 'borrador'
  });
  store.cyclePlanStatus(plan.id);
  assert.equal(store.getState().plans[0].status, 'en_curso');

  const st = store.addStudent({ name: 'Ana Gómez', course: 'Micro:bit 5to' });
  store.updateStudent(st.id, { grade: 'MB', notes: 'Muy participativa' });
  assert.equal(store.getState().students[0].grade, 'MB');

  const res = store.addResource({
    title: 'MakeCode',
    category: 'Micro:bit',
    url: 'https://makecode.microbit.org/'
  });
  assert.equal(store.getState().resources.length, 1);
  store.deleteResource(res.id);
  assert.equal(store.getState().resources.length, 0);
});
