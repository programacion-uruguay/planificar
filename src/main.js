/**
 * Punto de entrada principal de Planificar.
 * Conecta el Store reactivo con los componentes de interfaz y eventos.
 * @module main
 */

import { THEME_STORAGE_KEY, getStatusMeta } from './config/constants.js';
import { createStore } from './state/store.js';
import { downloadIcsFile } from './services/icsExporter.js';
import { createToast } from './utils/dom.js';
import { renderSummaryBar } from './components/SummaryBar.js';
import { renderWeekSchedule } from './components/WeekSchedule.js';
import { renderProjectsBoard } from './components/ProjectsBoard.js';
import { renderKitsChecklist } from './components/KitsChecklist.js';
import { renderSpecialsList } from './components/SpecialsList.js';

const store = createStore();
const showToast = createToast(document.getElementById('toast'));

const dom = {
  weekGrid: document.getElementById('week-grid'),
  projectsList: document.getElementById('projects-list'),
  kitsList: document.getElementById('kits-list'),
  specialsList: document.getElementById('specials-list'),
  filterPendingKits: document.getElementById('filter-pending-kits'),
  modalCourse: document.getElementById('modal-course'),
  formCourse: document.getElementById('form-course'),
  modalSpecial: document.getElementById('modal-special'),
  formSpecial: document.getElementById('form-special'),
  themeToggle: document.getElementById('btn-theme-toggle'),
  importInput: document.getElementById('input-import-json')
};

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  if (dom.themeToggle) {
    dom.themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    dom.themeToggle.title = theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignorar en modo privado
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const prefersDark =
    globalThis.matchMedia && globalThis.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function renderApp(state) {
  renderSummaryBar(state);
  renderWeekSchedule(dom.weekGrid, state);
  renderProjectsBoard(dom.projectsList, state);
  renderKitsChecklist(dom.kitsList, state, {
    onlyPending: Boolean(dom.filterPendingKits?.checked)
  });
  renderSpecialsList(dom.specialsList, state);
}

function openCourseModal(courseId = null) {
  const title = document.getElementById('modal-course-title');
  dom.formCourse.reset();

  if (courseId) {
    const c = store.getState().courses.find((item) => item.id === courseId);
    if (!c) return;
    title.textContent = 'Editar Curso';
    document.getElementById('course-id').value = c.id;
    document.getElementById('course-name').value = c.name;
    document.getElementById('course-day').value = c.day;
    document.getElementById('course-start').value = c.start;
    document.getElementById('course-end').value = c.end;
    document.getElementById('course-room').value = c.room;
    document.getElementById('course-project').value = c.project || '';
    document.getElementById('course-present').value = c.present;
    document.getElementById('course-total').value = c.total;
    document.getElementById('course-progress').value = c.progress;
    document.getElementById('course-progress-val').textContent = String(c.progress);
    document.getElementById('course-status').value = c.status;
  } else {
    title.textContent = 'Nuevo Curso';
    document.getElementById('course-id').value = '';
    document.getElementById('course-progress-val').textContent = '40';
  }
  dom.modalCourse.showModal();
}

function openSpecialModal() {
  dom.formSpecial.reset();
  document.getElementById('special-date').value = new Date().toISOString().slice(0, 10);
  dom.modalSpecial.showModal();
}

/* Suscripción reactiva al Store */
store.subscribe(renderApp);

/* Navegación por pestañas */
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', active ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const isMatch = panel.id === `tab-${tab}`;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });
  });
});

/* Acciones globales de barra superior */
dom.themeToggle?.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

document.getElementById('btn-new-course').addEventListener('click', () => openCourseModal());
document.getElementById('btn-new-special').addEventListener('click', openSpecialModal);
document.getElementById('btn-new-special-inline').addEventListener('click', openSpecialModal);

document.getElementById('btn-export-ics').addEventListener('click', () => {
  downloadIcsFile(store.getState());
  showToast('Archivo agenda-planificar.ics descargado');
});

document.getElementById('btn-export-json').addEventListener('click', () => {
  const blob = new Blob([store.exportJson()], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `respaldo-planificar-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Respaldo JSON descargado');
});

document.getElementById('btn-import-json').addEventListener('click', () => {
  dom.importInput.click();
});

dom.importInput.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const text = await file.text();
    store.importJson(text);
    showToast('Agenda importada correctamente');
  } catch {
    showToast('Error: archivo JSON inválido');
  } finally {
    dom.importInput.value = '';
  }
});

document.getElementById('btn-reset-demo').addEventListener('click', () => {
  store.resetDemo();
  showToast('Datos de ejemplo restaurados');
});

document.getElementById('btn-clear-all').addEventListener('click', () => {
  store.clearAll();
  showToast('Agenda vaciada');
});

dom.filterPendingKits.addEventListener('change', () => renderApp(store.getState()));

document.getElementById('course-progress').addEventListener('input', (e) => {
  document.getElementById('course-progress-val').textContent = e.target.value;
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.closeModal).close();
  });
});

/* Formularios */
dom.formCourse.addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('course-id').value;
  const payload = {
    name: document.getElementById('course-name').value,
    day: document.getElementById('course-day').value,
    start: document.getElementById('course-start').value,
    end: document.getElementById('course-end').value,
    room: document.getElementById('course-room').value,
    project: document.getElementById('course-project').value,
    present: document.getElementById('course-present').value,
    total: document.getElementById('course-total').value,
    progress: document.getElementById('course-progress').value,
    status: document.getElementById('course-status').value
  };

  if (id) {
    store.updateCourse(id, payload);
    showToast('Curso actualizado');
  } else {
    store.addCourse(payload);
    showToast('Curso agregado');
  }
  dom.modalCourse.close();
});

dom.formSpecial.addEventListener('submit', (e) => {
  e.preventDefault();
  store.addSpecial({
    title: document.getElementById('special-title').value,
    type: document.getElementById('special-type').value,
    course: document.getElementById('special-course').value,
    date: document.getElementById('special-date').value,
    time: document.getElementById('special-time').value,
    location: document.getElementById('special-location').value,
    notes: document.getElementById('special-notes').value
  });
  dom.modalSpecial.close();
  showToast('Fecha especial agendada');
});

/* Delegación de eventos en tarjetas */
document.addEventListener('click', (e) => {
  const target = e.target.closest('button');
  if (!target) return;

  if (target.dataset.cycleStatus) {
    const next = store.cycleProjectStatus(target.dataset.cycleStatus);
    if (next) showToast(`Estado: ${next.label}`);
  } else if (target.dataset.setStatus) {
    store.setProjectStatus(target.dataset.setStatus, target.dataset.statusVal);
    showToast(`Estado: ${getStatusMeta(target.dataset.statusVal).label}`);
  } else if (target.dataset.attInc) {
    store.adjustAttendance(target.dataset.attInc, 1);
  } else if (target.dataset.attDec) {
    store.adjustAttendance(target.dataset.attDec, -1);
  } else if (target.dataset.progInc) {
    store.adjustProgress(target.dataset.progInc, 5);
  } else if (target.dataset.progDec) {
    store.adjustProgress(target.dataset.progDec, -5);
  } else if (target.dataset.editCourse) {
    openCourseModal(target.dataset.editCourse);
  } else if (target.dataset.deleteCourse) {
    store.deleteCourse(target.dataset.deleteCourse);
    showToast('Curso eliminado');
  } else if (target.dataset.removeKit) {
    store.removeKit(target.dataset.removeKit, target.dataset.kitId);
  } else if (target.dataset.deleteSpecial) {
    store.deleteSpecial(target.dataset.deleteSpecial);
    showToast('Fecha especial eliminada');
  }
});

document.addEventListener('change', (e) => {
  const target = e.target;
  if (target.dataset?.toggleKit) {
    store.toggleKit(target.dataset.toggleKit, target.dataset.kitId);
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset?.addKitForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addKit(form.dataset.addKitForm, input.value);
    input.value = '';
    showToast('Material agregado al checklist');
  }
});

initTheme();
renderApp(store.getState());
