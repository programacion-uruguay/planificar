/**
 * Punto de entrada de Planificar.
 * Conecta el Store (datos) con los componentes (vista), la barra lateral
 * colapsable y todas las herramientas docentes.
 * @module main
 */

import {
  DAY_SHORT,
  PROJECT_STATUSES,
  SIDEBAR_STORAGE_KEY,
  THEME_STORAGE_KEY,
  getStatusMeta
} from './config/constants.js';
import { createStore } from './state/store.js';
import { downloadIcsFile } from './services/icsExporter.js';
import { createToast } from './utils/dom.js';
import { setTonePalette, toneForName } from './utils/color.js';
import { formatWeekLabel, getWeekDays, toIsoDate, toMinutes } from './utils/time.js';
import { renderSummaryBar } from './components/SummaryBar.js';
import { renderCalendarGrid } from './components/CalendarGrid.js';
import { renderCourseDrawer } from './components/CourseDrawer.js';
import { renderProjectsBoard } from './components/ProjectsBoard.js';
import { renderKitsChecklist } from './components/KitsChecklist.js';
import { renderSpecialsList } from './components/SpecialsList.js';
import { renderPlansView } from './components/PlansView.js';
import { renderGroupsView } from './components/GroupsView.js';
import { renderResourcesView } from './components/ResourcesView.js';

const store = createStore();
const toast = createToast(document.getElementById('toast'));
const $ = (id) => document.getElementById(id);

const VIEW_TITLES = {
  semana: 'Semana',
  proyectos: 'Proyectos y entregas',
  materiales: 'Materiales y kits',
  fechas: 'Fechas especiales',
  planificacion: 'Planificación de clases',
  grupos: 'Grupos y estudiantes',
  recursos: 'Banco de recursos'
};

const jsToDay = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes' };

const ui = {
  view: 'semana',
  weekOffset: 0,
  activeDay: jsToDay[new Date().getDay()] || 'Lunes',
  openCourseId: null
};

const el = {
  summary: $('summary'),
  weekNav: $('week-nav'),
  weekLabel: $('week-label'),
  sectionTitle: $('section-title'),
  daySwitcher: $('day-switcher'),
  calendar: $('calendar'),
  projects: $('projects'),
  kits: $('kits'),
  specials: $('specials'),
  plans: $('plans'),
  groups: $('groups'),
  resources: $('resources'),
  filterPending: $('filter-pending-kits'),
  filterPlanCourse: $('filter-plan-course'),
  filterResourceCat: $('filter-resource-cat'),
  drawer: $('drawer'),
  drawerContent: $('drawer-content'),
  modalCourse: $('modal-course'),
  formCourse: $('form-course'),
  courseError: $('course-error'),
  modalSpecial: $('modal-special'),
  formSpecial: $('form-special'),
  modalPlan: $('modal-plan'),
  formPlan: $('form-plan'),
  modalResource: $('modal-resource'),
  formResource: $('form-resource'),
  themeToggle: $('btn-theme-toggle'),
  importInput: $('input-import-json'),
  menu: document.querySelector('.menu'),
  sidebarCollapse: $('btn-sidebar-collapse'),
  mobileMenuBtn: $('btn-mobile-menu'),
  sidebarBackdrop: $('sidebar-backdrop')
};

/* ------------------------------------------------------------------ */
/* Sidebar colapsable (escritorio) + drawer (móvil)                   */
/* ------------------------------------------------------------------ */
function setSidebarCollapsed(collapsed) {
  document.body.classList.toggle('sidebar-collapsed', collapsed);
  if (el.sidebarCollapse) {
    el.sidebarCollapse.textContent = collapsed ? '⟩' : '⟨';
    el.sidebarCollapse.setAttribute(
      'aria-label',
      collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral'
    );
    el.sidebarCollapse.title = collapsed ? 'Expandir barra lateral' : 'Colapsar barra lateral';
  }
  try {
    localStorage.setItem(SIDEBAR_STORAGE_KEY, collapsed ? '1' : '0');
  } catch {
    /* modo privado */
  }
}

function initSidebar() {
  let saved = '0';
  try {
    saved = localStorage.getItem(SIDEBAR_STORAGE_KEY) || '0';
  } catch {
    saved = '0';
  }
  setSidebarCollapsed(saved === '1');
}

function closeMobileSidebar() {
  document.body.classList.remove('sidebar-open');
}

el.sidebarCollapse?.addEventListener('click', () => {
  setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
});

el.mobileMenuBtn?.addEventListener('click', () => {
  document.body.classList.toggle('sidebar-open');
});

el.sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

/* ------------------------------------------------------------------ */
/* Render                                                             */
/* ------------------------------------------------------------------ */
function updateSidebarBadges(state) {
  const pendingKits = (state.courses || []).flatMap((c) => c.kits || []).filter((k) => !k.ready).length;
  $('badge-courses').textContent = String((state.courses || []).length);
  $('badge-kits').textContent = String(pendingKits);
  $('badge-specials').textContent = String((state.specials || []).length);
  $('badge-plans').textContent = String((state.plans || []).length);
  $('badge-students').textContent = String((state.students || []).length);
  $('badge-resources').textContent = String((state.resources || []).length);
}

function syncPlanCourseFilter(state) {
  const current = el.filterPlanCourse.value;
  const names = [
    ...new Set([
      ...(state.courses || []).map((c) => c.name),
      ...(state.plans || []).map((p) => p.course).filter(Boolean)
    ])
  ];
  el.filterPlanCourse.innerHTML =
    '<option value="">Todos los grupos</option>' +
    names.map((n) => `<option value="${n.replaceAll('"', '&quot;')}">${n}</option>`).join('');
  if (names.includes(current)) el.filterPlanCourse.value = current;
}

function renderDaySwitcher(state, weekDays) {
  const todayIso = toIsoDate(new Date());
  el.daySwitcher.innerHTML = weekDays
    .map((wd) => {
      const dots = state.courses
        .filter((c) => c.day === wd.day)
        .slice(0, 4)
        .map((c) => `<i class="tone-${toneForName(c.name)}"></i>`)
        .join('');
      const cls = [wd.day === ui.activeDay ? 'is-active' : '', wd.iso === todayIso ? 'is-today' : ''].join(' ');
      return `
        <button type="button" class="day-pill ${cls}" role="tab" aria-selected="${wd.day === ui.activeDay}" data-select-day="${wd.day}">
          <span class="cal-dow">${DAY_SHORT[wd.day]}</span>
          <strong>${wd.date.getDate()}</strong>
          <span class="day-pill-dots">${dots}</span>
        </button>`;
    })
    .join('');
}

function render(state = store.getState()) {
  const now = new Date();
  const weekDays = getWeekDays(now, ui.weekOffset);
  setTonePalette(state.courses);

  el.weekLabel.textContent = formatWeekLabel(weekDays);
  updateSidebarBadges(state);
  syncPlanCourseFilter(state);

  renderSummaryBar(el.summary, state, { now });
  renderDaySwitcher(state, weekDays);
  renderCalendarGrid(el.calendar, state, { weekDays, activeDay: ui.activeDay, now });
  renderProjectsBoard(el.projects, state);
  renderKitsChecklist(el.kits, state, { onlyPending: el.filterPending.checked });
  renderSpecialsList(el.specials, state, { now });
  renderPlansView(el.plans, state, { filterCourse: el.filterPlanCourse.value });
  renderGroupsView(el.groups, state);
  renderResourcesView(el.resources, state, { category: el.filterResourceCat.value });

  if (ui.openCourseId) {
    const course = state.courses.find((c) => c.id === ui.openCourseId);
    if (course) {
      renderCourseDrawer(el.drawerContent, course);
    } else {
      closeDrawer();
    }
  }
}

store.subscribe(render);

/* ------------------------------------------------------------------ */
/* Tema                                                               */
/* ------------------------------------------------------------------ */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  el.themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
  el.themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* modo privado */
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const prefersDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

/* ------------------------------------------------------------------ */
/* Vistas, semana y día                                               */
/* ------------------------------------------------------------------ */
function setView(view) {
  ui.view = view;
  const isSemana = view === 'semana';
  el.weekNav.hidden = !isSemana;
  el.sectionTitle.hidden = isSemana;
  el.sectionTitle.textContent = VIEW_TITLES[view] || 'Planificar';
  el.summary.hidden = !isSemana;

  document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach((item) => {
    const active = item.dataset.view === view;
    item.classList.toggle('is-active', active);
    item.setAttribute('aria-selected', String(active));
  });

  document.querySelectorAll('.view').forEach((panel) => {
    const active = panel.id === `view-${view}`;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });

  closeMobileSidebar();
}

document.querySelectorAll('.sidebar-nav .nav-item[data-view]').forEach((item) => {
  item.addEventListener('click', () => setView(item.dataset.view));
});

$('btn-prev-week').addEventListener('click', () => {
  ui.weekOffset -= 1;
  render();
});
$('btn-next-week').addEventListener('click', () => {
  ui.weekOffset += 1;
  render();
});
$('btn-today').addEventListener('click', () => {
  ui.weekOffset = 0;
  ui.activeDay = jsToDay[new Date().getDay()] || 'Lunes';
  setView('semana');
  render();
});

/* ------------------------------------------------------------------ */
/* Panel de detalle                                                   */
/* ------------------------------------------------------------------ */
function openDrawer(courseId) {
  const course = store.getState().courses.find((c) => c.id === courseId);
  if (!course) return;
  ui.openCourseId = courseId;
  renderCourseDrawer(el.drawerContent, course);
  if (!el.drawer.open) el.drawer.showModal();
}

function closeDrawer() {
  ui.openCourseId = null;
  if (el.drawer.open) el.drawer.close();
}

el.drawer.addEventListener('close', () => {
  ui.openCourseId = null;
});

document.querySelectorAll('dialog').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

/* ------------------------------------------------------------------ */
/* Modales                                                            */
/* ------------------------------------------------------------------ */
const pad = (n) => String(n).padStart(2, '0');

function openCourseModal({ courseId = null, day = null, hour = null } = {}) {
  el.formCourse.reset();
  el.courseError.hidden = true;
  $('course-id').value = '';

  if (courseId) {
    const c = store.getState().courses.find((item) => item.id === courseId);
    if (!c) return;
    $('modal-course-title').textContent = 'Editar clase';
    $('course-id').value = c.id;
    $('course-name').value = c.name;
    $('course-day').value = c.day;
    $('course-start').value = c.start;
    $('course-end').value = c.end;
    $('course-room').value = c.room;
    $('course-project').value = c.project || '';
    $('course-present').value = c.present;
    $('course-total').value = c.total;
    $('course-progress').value = c.progress;
    $('course-status').value = c.status;
  } else {
    $('modal-course-title').textContent = 'Nueva clase';
    $('course-day').value = day || ui.activeDay;
    if (hour !== null) {
      $('course-start').value = `${pad(hour)}:00`;
      $('course-end').value = `${pad(Math.min(hour + 1, 23))}:00`;
    }
  }
  $('course-progress-val').textContent = $('course-progress').value;
  el.modalCourse.showModal();
  $('course-name').focus();
}

$('course-progress').addEventListener('input', (e) => {
  $('course-progress-val').textContent = e.target.value;
});

el.formCourse.addEventListener('submit', (e) => {
  e.preventDefault();
  const payload = {
    name: $('course-name').value,
    day: $('course-day').value,
    start: $('course-start').value,
    end: $('course-end').value,
    room: $('course-room').value,
    project: $('course-project').value,
    present: $('course-present').value,
    total: $('course-total').value,
    progress: $('course-progress').value,
    status: $('course-status').value
  };

  const error = !payload.name.trim()
    ? 'Escribe el nombre del grupo.'
    : !payload.start || !payload.end
      ? 'Indica la hora de inicio y de fin.'
      : toMinutes(payload.end) <= toMinutes(payload.start)
        ? 'La hora de fin debe ser posterior a la de inicio.'
        : '';

  if (error) {
    el.courseError.textContent = error;
    el.courseError.hidden = false;
    return;
  }

  const id = $('course-id').value;
  if (id) {
    store.updateCourse(id, payload);
    toast('Clase actualizada');
  } else {
    const created = store.addCourse(payload);
    ui.activeDay = created.day;
    render();
    toast('Clase creada');
  }
  el.modalCourse.close();
});

function openSpecialModal() {
  el.formSpecial.reset();
  $('special-date').value = toIsoDate(new Date());
  el.modalSpecial.showModal();
  $('special-title').focus();
}

el.formSpecial.addEventListener('submit', (e) => {
  e.preventDefault();
  store.addSpecial({
    title: $('special-title').value,
    type: $('special-type').value,
    course: $('special-course').value,
    date: $('special-date').value,
    time: $('special-time').value,
    location: $('special-location').value,
    notes: $('special-notes').value
  });
  el.modalSpecial.close();
  toast('Fecha especial agendada');
});

function openPlanModal() {
  el.formPlan.reset();
  el.modalPlan.showModal();
  $('plan-title').focus();
}

el.formPlan.addEventListener('submit', (e) => {
  e.preventDefault();
  store.addPlan({
    title: $('plan-title').value,
    course: $('plan-course').value,
    status: $('plan-status').value,
    objectives: $('plan-objectives').value,
    contents: $('plan-contents').value,
    activities: $('plan-activities').value
  });
  el.modalPlan.close();
  toast('Planificación guardada');
});

function openResourceModal() {
  el.formResource.reset();
  el.modalResource.showModal();
  $('resource-title').focus();
}

el.formResource.addEventListener('submit', (e) => {
  e.preventDefault();
  store.addResource({
    title: $('resource-title').value,
    category: $('resource-category').value,
    url: $('resource-url').value,
    description: $('resource-description').value
  });
  el.modalResource.close();
  toast('Recurso agregado');
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(btn.dataset.closeModal).close());
});

/* ------------------------------------------------------------------ */
/* Acciones de barra superior, menú y pie de sidebar                  */
/* ------------------------------------------------------------------ */
const closeMenu = () => el.menu.removeAttribute('open');

function triggerExportIcs() {
  closeMenu();
  closeMobileSidebar();
  downloadIcsFile(store.getState());
  toast('Archivo .ics descargado — impórtalo en Google Calendar');
}

function triggerExportJson() {
  closeMenu();
  closeMobileSidebar();
  const blob = new Blob([store.exportJson()], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), {
    href: url,
    download: `respaldo-planificar-${toIsoDate(new Date())}.json`
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast('Respaldo descargado');
}

document.addEventListener('click', (e) => {
  if (el.menu.open && !el.menu.contains(e.target)) closeMenu();
});

el.themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

$('btn-new-course').addEventListener('click', () => openCourseModal());
$('btn-new-special-inline').addEventListener('click', openSpecialModal);
$('btn-new-plan').addEventListener('click', openPlanModal);
$('btn-new-resource').addEventListener('click', openResourceModal);

$('btn-new-special').addEventListener('click', () => {
  closeMenu();
  openSpecialModal();
});
$('btn-new-plan-menu').addEventListener('click', () => {
  closeMenu();
  openPlanModal();
});
$('btn-new-resource-menu').addEventListener('click', () => {
  closeMenu();
  openResourceModal();
});

$('btn-export-ics').addEventListener('click', triggerExportIcs);
$('btn-sidebar-ics').addEventListener('click', triggerExportIcs);
$('btn-export-json').addEventListener('click', triggerExportJson);
$('btn-sidebar-backup').addEventListener('click', triggerExportJson);

$('btn-import-json').addEventListener('click', () => {
  closeMenu();
  el.importInput.click();
});

el.importInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    store.importJson(await file.text());
    toast('Respaldo importado');
  } catch {
    toast('El archivo no es un respaldo válido');
  } finally {
    el.importInput.value = '';
  }
});

$('btn-reset-demo').addEventListener('click', () => {
  closeMenu();
  if (!confirm('¿Reemplazar los datos actuales por los de ejemplo?')) return;
  store.resetDemo();
  toast('Ejemplo restaurado');
});

$('btn-clear-all').addEventListener('click', () => {
  closeMenu();
  if (!confirm('¿Vaciar toda la plataforma? Te recomendamos descargar un respaldo antes.')) return;
  store.clearAll();
  toast('Datos vaciados');
});

el.filterPending.addEventListener('change', () => render());
el.filterPlanCourse.addEventListener('change', () => render());
el.filterResourceCat.addEventListener('change', () => render());

/* ------------------------------------------------------------------ */
/* Delegación de eventos                                              */
/* ------------------------------------------------------------------ */
document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;

  if (d.openCourse) openDrawer(d.openCourse);
  else if (d.slotDay) openCourseModal({ day: d.slotDay, hour: Number(d.slotHour) });
  else if (d.selectDay) {
    ui.activeDay = d.selectDay;
    render();
  } else if (d.gotoSpecials !== undefined) setView('fechas');
  else if (d.closeDrawer !== undefined) closeDrawer();
  else if (d.attInc) store.adjustAttendance(d.attInc, 1);
  else if (d.attDec) store.adjustAttendance(d.attDec, -1);
  else if (d.progInc) store.adjustProgress(d.progInc, 5);
  else if (d.progDec) store.adjustProgress(d.progDec, -5);
  else if (d.setStatus) {
    store.setProjectStatus(d.setStatus, d.statusVal);
    toast(getStatusMeta(d.statusVal).label);
  } else if (d.moveStatus) {
    const course = store.getState().courses.find((c) => c.id === d.moveStatus);
    if (!course) return;
    const idx = PROJECT_STATUSES.findIndex((s) => s.id === course.status);
    const next = PROJECT_STATUSES[idx + Number(d.dir)];
    if (next) {
      store.setProjectStatus(course.id, next.id);
      toast(`${course.name}: ${next.label}`);
    }
  } else if (d.editCourse) {
    closeDrawer();
    openCourseModal({ courseId: d.editCourse });
  } else if (d.deleteCourse) {
    const course = store.getState().courses.find((c) => c.id === d.deleteCourse);
    if (course && confirm(`¿Eliminar la clase "${course.name}"?`)) {
      closeDrawer();
      store.deleteCourse(course.id);
      toast('Clase eliminada');
    }
  } else if (d.removeKit) store.removeKit(d.removeKit, d.kitId);
  else if (d.deleteSpecial) {
    if (confirm('¿Eliminar esta fecha especial?')) {
      store.deleteSpecial(d.deleteSpecial);
      toast('Fecha eliminada');
    }
  } else if (d.cyclePlan) {
    const next = store.cyclePlanStatus(d.cyclePlan);
    if (next) toast(`Planificación: ${next.emoji} ${next.label}`);
  } else if (d.deletePlan) {
    if (confirm('¿Eliminar esta planificación?')) {
      store.deletePlan(d.deletePlan);
      toast('Planificación eliminada');
    }
  } else if (d.deleteStudent) {
    store.deleteStudent(d.deleteStudent);
    toast('Estudiante quitado');
  } else if (d.deleteResource) {
    if (confirm('¿Eliminar este recurso?')) {
      store.deleteResource(d.deleteResource);
      toast('Recurso eliminado');
    }
  }
});

document.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d?.toggleKit) store.toggleKit(d.toggleKit, d.kitId);
  else if (d?.studentGrade) store.updateStudent(d.studentGrade, { grade: e.target.value });
  else if (d?.studentNotes) store.updateStudent(d.studentNotes, { notes: e.target.value });
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset?.addKitForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addKit(form.dataset.addKitForm, input.value);
    toast('Material agregado');
    requestAnimationFrame(() => {
      document.querySelector(`[data-add-kit-form="${form.dataset.addKitForm}"] input`)?.focus();
    });
  } else if (form.dataset?.addStudentForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addStudent({ name: input.value, course: form.dataset.addStudentForm });
    toast('Estudiante agregado');
    requestAnimationFrame(() => {
      document.querySelector(`[data-add-student-form="${form.dataset.addStudentForm}"] input`)?.focus();
    });
  }
});

/* ------------------------------------------------------------------ */
/* Inicio                                                             */
/* ------------------------------------------------------------------ */
initTheme();
initSidebar();
setView(ui.view);
render();

setInterval(() => render(), 60_000);
