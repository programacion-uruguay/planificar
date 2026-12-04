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
    subgroup: 'Equipo 1',
    teacher: 'Prof. Laura',
    startDate: '2026-03-01',
    endDate: '2026-12-15',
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
  assert.equal(store.getState().courses[0].subgroup, 'Equipo 1');
  assert.equal(store.getState().courses[0].teacher, 'Prof. Laura');
  assert.equal(store.getState().courses[0].startDate, '2026-03-01');
  assert.equal(store.getState().courses[0].endDate, '2026-12-15');
});

test('store soporta planificaciones, estudiantes y recursos educativos (schema v2)', () => {
  const storage = createMemoryStorage();
  const store = createStore(storage);
  store.clearAll();

  const plan = store.addPlan({
    title: 'Unidad Sensores',
    course: 'Micro:bit 5to',
    teacher: 'Prof. Laura',
    day: 'Martes',
    date: '2026-12-08',
    objectives: 'Leer temperatura',
    status: 'borrador'
  });
  store.cyclePlanStatus(plan.id);
  assert.equal(store.getState().plans[0].status, 'en_curso');
  assert.equal(store.getState().plans[0].teacher, 'Prof. Laura');
  assert.equal(store.getState().plans[0].day, 'Martes');
  assert.ok(store.getState().teachers.includes('Prof. Laura'));

  const st = store.addStudent({
    name: 'Ana Gómez',
    birthDate: '2016-05-14',
    year: '2026',
    course: 'Micro:bit 5to',
    photo: 'data:image/jpeg;base64,abc',
    history: [{ date: '2025', text: 'Inicio de seguimiento' }]
  });
  store.updateStudent(st.id, {
    grade: 'MB',
    notes: 'Muy participativa',
    history: [
      { date: '2025', text: 'Inicio de seguimiento' },
      { date: '2026', text: 'Excelente avance' }
    ]
  });
  const updated = store.getState().students[0];
  assert.equal(updated.grade, 'MB');
  assert.equal(updated.birthDate, '2016-05-14');
  assert.equal(updated.year, '2026');
  assert.equal(updated.photo, 'data:image/jpeg;base64,abc');
  assert.equal(updated.history.length, 2);
  assert.equal(updated.history[1].date, '2026');

  const migrated = migrateState({
    students: [{ name: 'Sin historial', history: [{ date: '', text: '' }, { date: '2024', text: 'Nota' }] }]
  });
  assert.equal(migrated.students[0].history.length, 1);
  assert.equal(migrated.students[0].photo, '');
  assert.equal(migrated.students[0].year, '');
  assert.deepEqual(migrated.students[0].teacherNotes, []);

  const tn = store.addTeacherNote(st.id, { author: 'Prof. Laura', text: 'Trabajó muy bien en equipo', date: '04/12/2026' });
  assert.equal(store.getState().students[0].teacherNotes.length, 1);
  assert.equal(tn.author, 'Prof. Laura');
  store.deleteTeacherNote(st.id, tn.id);
  assert.equal(store.getState().students[0].teacherNotes.length, 0);

  const res = store.addResource({
    title: 'MakeCode',
    category: 'Micro:bit',
    url: 'https://makecode.microbit.org/'
  });
  assert.equal(store.getState().resources.length, 1);
  store.deleteResource(res.id);
  assert.equal(store.getState().resources.length, 0);

  const authAdmin = store.authenticateUser('admin', '123');
  assert.equal(authAdmin?.role, 'admin');
  assert.equal(store.authenticateUser('admin', 'wrong'), null);

  const newDocente = store.addUser({
    username: 'sofia',
    password: '456',
    name: 'Prof. Sofía',
    role: 'docente'
  });
  assert.equal(newDocente?.role, 'docente');
  assert.ok(store.getState().teachers.includes('Prof. Sofía'));
  const authDoc = store.authenticateUser('sofia', '456');
  assert.equal(authDoc?.name, 'Prof. Sofía');
  assert.equal(authDoc?.role, 'docente');
});

test('splitGroupIntoTeams reparte estudiantes entre Equipo 1 y Equipo 2 y clearGroupSubgroups los limpia', () => {
  const storage = createMemoryStorage();
  const store = createStore(storage);
  store.clearAll();

  store.addStudent({ name: 'Ana', course: '5 años B' });
  store.addStudent({ name: 'Bruno', course: '5 años B' });
  store.addStudent({ name: 'Clara', course: '5 años B' });
  store.addStudent({ name: 'Diego', course: '2do A' });

  store.splitGroupIntoTeams('5 años B', 'Equipo 1', 'Equipo 2');
  const fiveB = store.getState().students.filter((s) => s.course === '5 años B');
  assert.deepEqual(
    fiveB.map((s) => s.subgroup),
    ['Equipo 1', 'Equipo 1', 'Equipo 2']
  );
  assert.equal(store.getState().students.find((s) => s.name === 'Diego').subgroup, '');

  store.clearGroupSubgroups('5 años B');
  assert.ok(store.getState().students.filter((s) => s.course === '5 años B').every((s) => s.subgroup === ''));
});

test('syncFromStorage refleja cambios del docente en la instancia del administrador', () => {
  const sharedStorage = createMemoryStorage();
  const adminStore = createStore(sharedStorage);
  const docenteStore = createStore(sharedStorage);

  let adminNotified = 0;
  adminStore.subscribe(() => {
    adminNotified += 1;
  });

  docenteStore.addCourse({
    name: '5 años B',
    subgroup: 'Equipo 1',
    teacher: 'Prof. Laura',
    day: 'Martes',
    start: '12:00',
    end: '13:00',
    room: 'Lab 1'
  });
  docenteStore.addStudent({ name: 'Sofía', course: '5 años B' });
  docenteStore.splitGroupIntoTeams('5 años B', 'Equipo 1', 'Equipo 2');

  const changed = adminStore.syncFromStorage();
  assert.equal(changed, true);
  assert.equal(adminNotified, 1);
  assert.ok(
    adminStore
      .getState()
      .courses.some((c) => c.name === '5 años B' && c.subgroup === 'Equipo 1' && c.teacher === 'Prof. Laura')
  );
  assert.equal(
    adminStore.getState().students.find((s) => s.name === 'Sofía')?.subgroup,
    'Equipo 1'
  );
});

test('store soporta suplentes, días sin clases y supervisión de planificaciones', () => {
  const storage = createMemoryStorage();
  const store = createStore(storage);
  store.clearAll();

  const c = store.addCourse({
    name: '2do A',
    day: 'Lunes',
    start: '13:00',
    end: '15:00',
    room: 'Lab 1',
    teacher: 'Prof. Laura',
    substituteTeacher: 'Prof. Diego'
  });
  assert.equal(store.getState().courses.find((x) => x.id === c.id)?.substituteTeacher, 'Prof. Diego');

  const sp = store.addSpecial({
    title: 'Jornada institucional',
    type: 'Jornada institucional',
    date: '2026-12-10',
    noClasses: true
  });
  assert.equal(store.getState().specials.find((x) => x.id === sp.id)?.noClasses, true);

  const plan = store.addPlan({ title: 'Unidad 1', course: '2do A', teacher: 'Prof. Laura' });
  store.reviewPlan(plan.id, { adminReview: 'approved', adminFeedback: 'Excelente propuesta' });
  const updated = store.getState().plans.find((x) => x.id === plan.id);
  assert.equal(updated.adminReview, 'approved');
  assert.equal(updated.adminFeedback, 'Excelente propuesta');
});
