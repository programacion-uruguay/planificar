/**
 * Punto de entrada de Planificar.
 * Conecta el Store (datos) con los componentes (vista) y maneja el estado de UI:
 * vista activa, semana visible, día activo en móvil y clase abierta en el panel.
 * @module main
 */

import { DAY_SHORT, PROJECT_STATUSES, THEME_STORAGE_KEY, getStatusMeta } from './config/constants.js';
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

const store = createStore();
const toast = createToast(document.getElementById('toast'));
const $ = (id) => document.getElementById(id);

/* ------------------------------------------------------------------ */
/* Estado de interfaz (no se guarda)                                  */
/* ------------------------------------------------------------------ */
const jsToDay = { 1: 'Lunes', 2: 'Martes', 3: 'Miércoles', 4: 'Jueves', 5: 'Viernes' };

const ui = {
  view: 'semana',
  weekOffset: 0,
  activeDay: jsToDay[new Date().getDay()] || 'Lunes',
  openCourseId: null
};

const el = {
  summary: $('summary'),
  weekLabel: $('week-label'),
  daySwitcher: $('day-switcher'),
  calendar: $('calendar'),
  projects: $('projects'),
  kits: $('kits'),
  specials: $('specials'),
  filterPending: $('filter-pending-kits'),
  drawer: $('drawer'),
  drawerContent: $('drawer-content'),
  modalCourse: $('modal-course'),
  formCourse: $('form-course'),
  courseError: $('course-error'),
  modalSpecial: $('modal-special'),
  formSpecial: $('form-special'),
  themeToggle: $('btn-theme-toggle'),
  importInput: $('input-import-json'),
  menu: document.querySelector('.menu')
};

/* ------------------------------------------------------------------ */
/* Render                                                             */
/* ------------------------------------------------------------------ */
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
  renderSummaryBar(el.summary, state, { now });
  renderDaySwitcher(state, weekDays);
  renderCalendarGrid(el.calendar, state, { weekDays, activeDay: ui.activeDay, now });
  renderProjectsBoard(el.projects, state);
  renderKitsChecklist(el.kits, state, { onlyPending: el.filterPending.checked });
  renderSpecialsList(el.specials, state, { now });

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
  document.querySelectorAll('.view-tab').forEach((tab) => {
    const active = tab.dataset.view === view;
    tab.classList.toggle('is-active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  document.querySelectorAll('.view').forEach((panel) => {
    const active = panel.id === `view-${view}`;
    panel.classList.toggle('is-active', active);
    panel.hidden = !active;
  });
}

document.querySelectorAll('.view-tab').forEach((tab) => {
  tab.addEventListener('click', () => setView(tab.dataset.view));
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

/* Cerrar diálogos al tocar el fondo */
document.querySelectorAll('dialog').forEach((dlg) => {
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) dlg.close();
  });
});

/* ------------------------------------------------------------------ */
/* Modal de clase                                                     */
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

/* ------------------------------------------------------------------ */
/* Modal de fecha especial                                            */
/* ------------------------------------------------------------------ */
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

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(btn.dataset.closeModal).close());
});

/* ------------------------------------------------------------------ */
/* Barra superior y menú                                              */
/* ------------------------------------------------------------------ */
const closeMenu = () => el.menu.removeAttribute('open');

document.addEventListener('click', (e) => {
  if (el.menu.open && !el.menu.contains(e.target)) closeMenu();
});

el.themeToggle.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

$('btn-new-course').addEventListener('click', () => openCourseModal());
$('btn-new-special-inline').addEventListener('click', openSpecialModal);

$('btn-new-special').addEventListener('click', () => {
  closeMenu();
  openSpecialModal();
});

$('btn-export-ics').addEventListener('click', () => {
  closeMenu();
  downloadIcsFile(store.getState());
  toast('Archivo .ics descargado — impórtalo en Google Calendar');
});

$('btn-export-json').addEventListener('click', () => {
  closeMenu();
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
});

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
  if (!confirm('¿Reemplazar la agenda actual por los datos de ejemplo?')) return;
  store.resetDemo();
  toast('Ejemplo restaurado');
});

$('btn-clear-all').addEventListener('click', () => {
  closeMenu();
  if (!confirm('¿Vaciar toda la agenda? Te recomendamos descargar un respaldo antes.')) return;
  store.clearAll();
  toast('Agenda vaciada');
});

el.filterPending.addEventListener('change', () => render());

/* ------------------------------------------------------------------ */
/* Delegación de eventos (tarjetas, grilla, panel)                    */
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
  }
});

document.addEventListener('change', (e) => {
  const d = e.target.dataset;
  if (d?.toggleKit) store.toggleKit(d.toggleKit, d.kitId);
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (!form.dataset?.addKitForm) return;
  e.preventDefault();
  const input = form.querySelector('input');
  store.addKit(form.dataset.addKitForm, input.value);
  toast('Material agregado');
  // Mantener el foco para cargar varios materiales seguidos
  requestAnimationFrame(() => {
    document.querySelector(`[data-add-kit-form="${form.dataset.addKitForm}"] input`)?.focus();
  });
});

/* ------------------------------------------------------------------ */
/* Inicio                                                             */
/* ------------------------------------------------------------------ */
initTheme();
setView(ui.view);
render();

// Mueve la línea de "ahora" y la próxima clase cada minuto
setInterval(() => render(), 60_000);
