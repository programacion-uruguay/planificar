/**
 * Punto de entrada de Planificar.
 * Conecta el Store (datos) con los componentes (vista), la barra lateral
 * colapsable y todas las herramientas docentes.
 * @module main
 */

import {
  DAY_SHORT,
  PROJECT_STATUSES,
  SESSION_STORAGE_KEY,
  SIDEBAR_STORAGE_KEY,
  STORAGE_KEY,
  THEME_STORAGE_KEY,
  getStatusMeta
} from './config/constants.js';
import { createStore } from './state/store.js';
import { downloadIcsFile } from './services/icsExporter.js';
import { escapeHtml, createToast } from './utils/dom.js';
import { setTonePalette, toneForName } from './utils/color.js';
import {
  detectScheduleConflicts,
  formatWeekLabel,
  getWeekDays,
  toIsoDate,
  toMinutes
} from './utils/time.js';
import { renderSummaryBar } from './components/SummaryBar.js';
import { renderCalendarGrid, renderTeacherDayGrid } from './components/CalendarGrid.js';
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
  calendarMode: 'week',
  weekOffset: 0,
  activeDay: jsToDay[new Date().getDay()] || 'Lunes',
  openCourseId: null,
  openCourseDate: '',
  openTeamsGroup: null,
  mode: document.body.dataset.page === 'docente' ? 'docente' : 'admin',
  activeTeacher: '',
  session: null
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
  filterWeekDay: $('filter-week-day'),
  filterWeekTeacher: $('filter-week-teacher'),
  filterWeekRoom: $('filter-week-room'),
  conflictsBar: $('schedule-conflicts-bar'),
  filterPlanTeacher: $('filter-plan-teacher'),
  filterPlanDay: $('filter-plan-day'),
  filterPlanCourse: $('filter-plan-course'),
  filterStudentYear: $('filter-student-year'),
  filterStudentGroup: $('filter-student-group'),
  filterResourceCat: $('filter-resource-cat'),
  activeTeacherSelect: $('active-teacher-select'),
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
  modalStudent: $('modal-student'),
  formStudent: $('form-student'),
  studentError: $('student-error'),
  modalTeams: $('modal-teams'),
  teamsBody: $('teams-body'),
  modalCluster: $('modal-cluster'),
  clusterBody: $('cluster-body'),
  themeToggle: $('btn-theme-toggle'),
  appModePill: $('app-mode-pill'),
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

function syncTeacherFilters(state) {
  const teachers = [
    ...new Set([
      ...(state.teachers || []),
      ...(state.users || []).filter((u) => u.role === 'docente').map((u) => u.name).filter(Boolean),
      ...(state.courses || []).map((c) => c.teacher).filter(Boolean),
      ...(state.courses || []).map((c) => c.substituteTeacher).filter(Boolean),
      ...(state.plans || []).map((p) => p.teacher).filter(Boolean),
      ...(state.students || [])
        .flatMap((st) => st.teacherNotes || [])
        .map((n) => n.author)
        .filter((a) => a && a !== 'Docente')
    ])
  ];

  const currentPlanTeacher = el.filterPlanTeacher.value;
  el.filterPlanTeacher.innerHTML =
    '<option value="">Todos los docentes</option>' +
    teachers.map((t) => `<option value="${t.replaceAll('"', '&quot;')}">${t}</option>`).join('');
  if (teachers.includes(currentPlanTeacher)) el.filterPlanTeacher.value = currentPlanTeacher;

  const teacherDatalist = $('teacher-options');
  if (teacherDatalist) {
    teacherDatalist.innerHTML = teachers
      .map((t) => `<option value="${t.replaceAll('"', '&quot;')}"></option>`)
      .join('');
  }

  if (el.activeTeacherSelect) {
    if (!ui.activeTeacher || !teachers.includes(ui.activeTeacher)) {
      ui.activeTeacher = teachers[0] || 'Docente';
    }
    const list = teachers.length ? teachers : ['Docente'];
    el.activeTeacherSelect.innerHTML = list
      .map((t) => `<option value="${t.replaceAll('"', '&quot;')}">${t}</option>`)
      .join('');
    el.activeTeacherSelect.value = ui.activeTeacher;
  }
}

function syncStudentFilters(state) {
  const currentYear = el.filterStudentYear.value;
  const currentGroup = el.filterStudentGroup.value;
  const thisYear = String(new Date().getFullYear());
  const years = [
    ...new Set([
      '2024',
      '2025',
      '2026',
      thisYear,
      ...(state.students || []).map((st) => st.year).filter(Boolean)
    ])
  ].sort();

  el.filterStudentYear.innerHTML =
    '<option value="">Todos los años</option>' +
    years.map((y) => `<option value="${y}">${y}</option>`).join('');
  if (years.includes(currentYear)) el.filterStudentYear.value = currentYear;

  const groups = [
    ...new Set([
      ...(state.courses || []).map((c) => c.name),
      ...(state.students || []).map((st) => st.course).filter(Boolean),
      ...(state.plans || []).map((p) => p.course).filter(Boolean)
    ])
  ];
  el.filterStudentGroup.innerHTML =
    '<option value="">Todos los grupos</option>' +
    groups.map((g) => `<option value="${g.replaceAll('"', '&quot;')}">${g}</option>`).join('');
  if (groups.includes(currentGroup)) el.filterStudentGroup.value = currentGroup;

  const datalist = $('student-group-options');
  if (datalist) {
    datalist.innerHTML = groups.map((g) => `<option value="${g.replaceAll('"', '&quot;')}"></option>`).join('');
  }

  const subgroupDatalist = $('subgroup-options');
  if (subgroupDatalist) {
    const subgroups = [
      ...new Set([
        'Equipo 1',
        'Equipo 2',
        ...(state.courses || []).map((c) => c.subgroup).filter(Boolean),
        ...(state.students || []).map((st) => st.subgroup).filter(Boolean)
      ])
    ];
    subgroupDatalist.innerHTML = subgroups
      .map((s) => `<option value="${s.replaceAll('"', '&quot;')}"></option>`)
      .join('');
  }

  const roomDatalist = $('room-options');
  if (roomDatalist) {
    const rooms = [
      ...new Set(
        (state.courses || [])
          .map((c) => c.room)
          .filter((r) => r && r.toLowerCase() !== 'por definir')
      )
    ];
    roomDatalist.innerHTML = rooms
      .map((r) => `<option value="${r.replaceAll('"', '&quot;')}"></option>`)
      .join('');
  }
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

function syncWeekFilters(state) {
  if (el.filterWeekTeacher) {
    const curT = el.filterWeekTeacher.value;
    const teachers = [
      ...new Set([
        ...(state.teachers || []),
        ...(state.courses || []).map((c) => c.teacher).filter(Boolean),
        ...(state.courses || []).map((c) => c.substituteTeacher).filter(Boolean)
      ])
    ];
    el.filterWeekTeacher.innerHTML =
      '<option value="">Todos los docentes</option>' +
      teachers.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join('');
    if (teachers.includes(curT)) el.filterWeekTeacher.value = curT;
  }

  if (el.filterWeekRoom) {
    const curR = el.filterWeekRoom.value;
    const rooms = [
      ...new Set(
        (state.courses || [])
          .map((c) => c.room)
          .filter((r) => r && r.toLowerCase() !== 'por definir')
      )
    ];
    el.filterWeekRoom.innerHTML =
      '<option value="">Todas las aulas</option>' +
      rooms.map((r) => `<option value="${escapeHtml(r)}">${escapeHtml(r)}</option>`).join('');
    if (rooms.includes(curR)) el.filterWeekRoom.value = curR;
  }

  if (el.conflictsBar) {
    const { conflicts } = detectScheduleConflicts(state.courses || []);
    if (conflicts.length === 0) {
      el.conflictsBar.hidden = true;
      el.conflictsBar.innerHTML = '';
    } else {
      el.conflictsBar.hidden = false;
      const preview = conflicts
        .slice(0, 2)
        .map(
          (cf) =>
            `${cf.day}: ${cf.type === 'room' ? `Aula "${cf.label}"` : `Docente "${cf.label}"`} (${cf.a.name} / ${cf.b.name})`
        )
        .join(' · ');
      el.conflictsBar.innerHTML = `⚠️ <strong>${conflicts.length} choque${conflicts.length === 1 ? '' : 's'} de horario:</strong> ${escapeHtml(preview)}${conflicts.length > 2 ? '…' : ''}`;
    }
  }
}

function render(state = store.getState()) {
  const now = new Date();
  const weekDays = getWeekDays(now, ui.weekOffset);
  setTonePalette(state.courses);

  el.weekLabel.textContent = formatWeekLabel(weekDays);
  updateSidebarBadges(state);
  syncPlanCourseFilter(state);
  syncTeacherFilters(state);
  syncStudentFilters(state);
  syncWeekFilters(state);

  const isTeacherGrid = ui.mode === 'admin' && ui.calendarMode === 'teacher';
  if (el.filterWeekDay) {
    el.filterWeekDay.hidden = !isTeacherGrid;
    el.filterWeekDay.value = ui.activeDay;
  }
  if (el.filterWeekTeacher) {
    el.filterWeekTeacher.hidden = isTeacherGrid;
  }
  document.querySelectorAll('[data-cal-mode]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.calMode === ui.calendarMode);
  });

  renderSummaryBar(el.summary, state, { now });
  renderDaySwitcher(state, weekDays);
  if (isTeacherGrid) {
    renderTeacherDayGrid(el.calendar, state, {
      weekDays,
      activeDay: ui.activeDay,
      now,
      filterRoom: el.filterWeekRoom?.value || ''
    });
  } else {
    renderCalendarGrid(el.calendar, state, {
      weekDays,
      activeDay: ui.activeDay,
      now,
      mode: ui.mode,
      activeTeacher: ui.activeTeacher,
      filterTeacher: el.filterWeekTeacher?.value || '',
      filterRoom: el.filterWeekRoom?.value || ''
    });
  }
  renderProjectsBoard(el.projects, state);
  renderKitsChecklist(el.kits, state, { onlyPending: el.filterPending.checked });
  renderSpecialsList(el.specials, state, { now });
  renderPlansView(el.plans, state, {
    filterCourse: el.filterPlanCourse.value,
    filterTeacher: el.filterPlanTeacher.value,
    filterDay: el.filterPlanDay.value,
    mode: ui.mode,
    activeTeacher: ui.activeTeacher
  });
  renderGroupsView(el.groups, state, {
    filterYear: el.filterStudentYear.value,
    filterGroup: el.filterStudentGroup.value,
    mode: ui.mode,
    activeTeacher: ui.activeTeacher
  });
  renderResourcesView(el.resources, state, { category: el.filterResourceCat.value });

  if (ui.openCourseId) {
    const course = state.courses.find((c) => c.id === ui.openCourseId);
    if (course) {
      renderCourseDrawer(el.drawerContent, course, {
        dateIso: ui.openCourseDate,
        plans: state.plans
      });
    } else {
      closeDrawer();
    }
  }

  if (ui.openTeamsGroup && el.modalTeams?.open) {
    renderTeamsModal(ui.openTeamsGroup, state);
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
/* Sesión y control de acceso por página (admin.html / docente.html)  */
/* ------------------------------------------------------------------ */
function requireSession() {
  const page = document.body.dataset.page === 'docente' ? 'docente' : 'admin';
  let session = null;
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (raw) session = JSON.parse(raw);
  } catch {
    session = null;
  }

  const validUser = session
    ? (store.getState().users || []).find((u) => u.id === session.id && u.role === session.role)
    : null;

  if (!validUser) {
    window.location.replace('index.html');
    return false;
  }

  if (page === 'admin' && validUser.role !== 'admin') {
    window.location.replace('docente.html');
    return false;
  }

  ui.session = validUser;
  ui.mode = page;
  document.body.dataset.appMode = page;
  if (page === 'docente') {
    ui.activeTeacher = validUser.name;
  }
  if (el.appModePill) {
    el.appModePill.textContent =
      page === 'docente' ? `👩‍🏫 ${validUser.name}` : `🛡️ ${validUser.name}`;
  }
  return true;
}

$('btn-logout')?.addEventListener('click', () => {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    /* modo privado */
  }
  window.location.replace('index.html');
});

/* ------------------------------------------------------------------ */
/* Gestión de usuarios (solo Administrativo)                          */
/* ------------------------------------------------------------------ */
function renderUsersList() {
  const listEl = $('users-list');
  if (!listEl) return;
  const users = store.getState().users || [];
  listEl.innerHTML = users
    .map(
      (u) => `
      <div class="user-row">
        <div class="user-row-info">
          <strong>${u.role === 'admin' ? '🛡️' : '👩‍🏫'} ${u.name}</strong>
          <span class="user-row-meta">Usuario: <code>${u.username}</code> · Clave: <code>${u.password}</code> · ${u.role === 'admin' ? 'Administrativo' : 'Docente'}</span>
        </div>
        <button type="button" class="icon-btn sm" data-delete-user="${u.id}" aria-label="Eliminar ${u.name}">✕</button>
      </div>`
    )
    .join('');
}

$('btn-manage-users')?.addEventListener('click', () => {
  closeMobileSidebar();
  const err = $('user-error');
  if (err) err.hidden = true;
  renderUsersList();
  $('modal-users')?.showModal();
});

$('form-add-user')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('user-error');
  err.hidden = true;
  const name = $('user-fullname').value.trim();
  const role = $('user-role').value;
  const username = $('user-username').value.trim().toLowerCase();
  const password = $('user-password').value;

  if (!name || !username || !password) {
    err.textContent = 'Completa nombre, usuario y contraseña.';
    err.hidden = false;
    return;
  }

  const created = store.addUser({ name, role, username, password });
  if (!created) {
    err.textContent = 'Ese nombre de usuario ya existe.';
    err.hidden = false;
    return;
  }

  e.target.reset();
  renderUsersList();
  toast(`Usuario "${created.username}" registrado`);
});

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
function openDrawer(courseId, dateIso = '') {
  const state = store.getState();
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  ui.openCourseId = courseId;
  ui.openCourseDate = dateIso;
  renderCourseDrawer(el.drawerContent, course, {
    dateIso,
    plans: state.plans
  });
  if (!el.drawer.open) el.drawer.showModal();
}

function closeDrawer() {
  ui.openCourseId = null;
  ui.openCourseDate = '';
  if (el.drawer.open) el.drawer.close();
}

el.drawer.addEventListener('close', () => {
  ui.openCourseId = null;
  ui.openCourseDate = '';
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

const DAYS_LIST = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

function createScheduleRowElement({ day = 'Lunes', start = '08:00', end = '09:00' } = {}, allowRemove = true) {
  const row = document.createElement('div');
  row.className = 'schedule-row';

  const daySel = document.createElement('select');
  daySel.className = 'schedule-day-input';
  daySel.innerHTML = DAYS_LIST.map((d) => `<option value="${d}">${d}</option>`).join('');
  daySel.value = day;

  const startIn = document.createElement('input');
  startIn.type = 'time';
  startIn.className = 'schedule-start-input';
  startIn.required = true;
  startIn.step = '300';
  startIn.value = start;

  const endIn = document.createElement('input');
  endIn.type = 'time';
  endIn.className = 'schedule-end-input';
  endIn.required = true;
  endIn.step = '300';
  endIn.value = end;

  const rmBtn = document.createElement('button');
  rmBtn.type = 'button';
  rmBtn.className = 'icon-btn sm';
  rmBtn.setAttribute('aria-label', 'Quitar horario');
  rmBtn.textContent = '✕';
  rmBtn.hidden = !allowRemove;
  rmBtn.addEventListener('click', () => {
    const list = $('course-schedules-list');
    if (list && list.children.length > 1) row.remove();
  });

  row.append(daySel, startIn, endIn, rmBtn);
  return row;
}

$('btn-add-schedule-row')?.addEventListener('click', () => {
  const list = $('course-schedules-list');
  if (!list) return;
  list.appendChild(createScheduleRowElement({ day: ui.activeDay, start: '08:00', end: '09:00' }, true));
});

const QUICK_TIME_SLOTS = [
  { start: '08:00', end: '10:00' },
  { start: '10:15', end: '11:45' },
  { start: '12:00', end: '13:00' },
  { start: '13:00', end: '15:00' },
  { start: '15:00', end: '16:30' }
];

function renderCourseQuickChips() {
  const groupWrap = $('quick-group-chips');
  const subgroupWrap = $('quick-subgroup-chips');
  const teacherWrap = $('quick-teacher-chips');
  const dayWrap = $('quick-day-chips');
  const timeWrap = $('quick-time-chips');
  const presetsWrap = $('quick-schedule-presets');
  if (!groupWrap) return;

  const state = store.getState();
  const groups = [
    ...new Set([
      ...(state.courses || []).map((c) => c.name),
      ...(state.students || []).map((st) => st.course).filter(Boolean),
      ...(state.plans || []).map((p) => p.course).filter(Boolean)
    ])
  ];
  const currentGroup = $('course-name')?.value.trim() || '';
  groupWrap.innerHTML = groups
    .map(
      (g) =>
        `<button type="button" class="qchip tone-${toneForName(g)} ${currentGroup === g ? 'is-selected' : ''}" data-pick-group="${escapeHtml(g)}">${escapeHtml(g)}</button>`
    )
    .join('');

  if (subgroupWrap) {
    const currentSub = $('course-subgroup')?.value.trim() || '';
    const subs = ['', 'Equipo 1', 'Equipo 2'];
    subgroupWrap.innerHTML = subs
      .map(
        (s) =>
          `<button type="button" class="qchip ${currentSub === s ? 'is-selected' : ''}" data-pick-subgroup="${escapeHtml(s)}">${escapeHtml(s || 'General')}</button>`
      )
      .join('');
  }

  if (teacherWrap) {
    const currentTeacher = $('course-teacher')?.value.trim() || '';
    const teachers = [
      ...new Set([
        ...(state.teachers || []),
        ...(state.users || []).filter((u) => u.role === 'docente').map((u) => u.name).filter(Boolean),
        ...(state.courses || []).map((c) => c.teacher).filter(Boolean)
      ])
    ];
    teacherWrap.innerHTML = teachers
      .map(
        (t) =>
          `<button type="button" class="qchip ${currentTeacher === t ? 'is-selected' : ''}" data-pick-teacher="${escapeHtml(t)}">👩‍🏫 ${escapeHtml(t)}</button>`
      )
      .join('');
  }

  const isEditing = Boolean($('course-id')?.value);
  if (presetsWrap) presetsWrap.hidden = isEditing;

  if (dayWrap && !isEditing) {
    const activeDays = new Set(
      [...document.querySelectorAll('#course-schedules-list .schedule-day-input')].map((s) => s.value)
    );
    dayWrap.innerHTML = DAYS.map(
      (d) =>
        `<button type="button" class="qchip ${activeDays.has(d) ? 'is-selected' : ''}" data-toggle-quick-day="${d}">${DAY_SHORT[d]}</button>`
    ).join('');
  }

  if (timeWrap && !isEditing) {
    const firstRow = document.querySelector('#course-schedules-list .schedule-row');
    const curStart = firstRow?.querySelector('.schedule-start-input')?.value || '';
    const curEnd = firstRow?.querySelector('.schedule-end-input')?.value || '';
    timeWrap.innerHTML = QUICK_TIME_SLOTS.map(
      (slot) =>
        `<button type="button" class="qchip ${curStart === slot.start && curEnd === slot.end ? 'is-selected' : ''}" data-pick-time-start="${slot.start}" data-pick-time-end="${slot.end}">${slot.start}–${slot.end}</button>`
    ).join('');
  }
}

function openCourseModal({
  courseId = null,
  day = null,
  hour = null,
  group = '',
  subgroup = '',
  teacher = ''
} = {}) {
  el.formCourse.reset();
  el.courseError.hidden = true;
  $('course-id').value = '';
  const list = $('course-schedules-list');
  const addBtn = $('btn-add-schedule-row');
  if (list) list.innerHTML = '';

  if (courseId) {
    const c = store.getState().courses.find((item) => item.id === courseId);
    if (!c) return;
    $('modal-course-title').textContent = 'Editar clase';
    $('course-id').value = c.id;
    $('course-name').value = c.name;
    if ($('course-subgroup')) $('course-subgroup').value = c.subgroup || '';
    if ($('course-teacher')) $('course-teacher').value = c.teacher || '';
    if ($('course-substitute-teacher')) $('course-substitute-teacher').value = c.substituteTeacher || '';
    $('course-room').value = c.room || '';
    if ($('course-start-date')) $('course-start-date').value = c.startDate || '';
    if ($('course-end-date')) $('course-end-date').value = c.endDate || '';
    if (addBtn) addBtn.hidden = true;
    list?.appendChild(createScheduleRowElement({ day: c.day, start: c.start, end: c.end }, false));
  } else {
    $('modal-course-title').textContent = group ? `Asignar clase · ${group}` : 'Asignar clase';
    if (addBtn) addBtn.hidden = false;
    if (teacher && $('course-teacher')) {
      $('course-teacher').value = teacher;
    }
    if (group) {
      $('course-name').value = group;
      const existing = store.getState().courses.find((c) => c.name === group);
      if (existing) {
        if ($('course-room') && existing.room) $('course-room').value = existing.room;
        if ($('course-teacher') && existing.teacher) $('course-teacher').value = existing.teacher;
      }
    }
    if (subgroup && $('course-subgroup')) {
      $('course-subgroup').value = subgroup;
    }
    const startVal = hour !== null ? `${pad(hour)}:00` : '08:00';
    const endVal = hour !== null ? `${pad(Math.min(hour + 1, 23))}:00` : '09:00';
    list?.appendChild(
      createScheduleRowElement({ day: day || ui.activeDay, start: startVal, end: endVal }, true)
    );
  }
  renderCourseQuickChips();
  el.modalCourse.showModal();
  if (group) {
    $('course-subgroup')?.focus();
  } else {
    $('course-name').focus();
  }
}

el.formCourse.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('course-name').value.trim();
  const startDate = $('course-start-date')?.value || '';
  const endDate = $('course-end-date')?.value || '';

  const rows = [...document.querySelectorAll('#course-schedules-list .schedule-row')].map((row) => ({
    day: row.querySelector('.schedule-day-input')?.value || 'Lunes',
    start: row.querySelector('.schedule-start-input')?.value || '',
    end: row.querySelector('.schedule-end-input')?.value || ''
  }));

  let error = '';
  if (!name) {
    error = 'Escribe el nombre del grupo.';
  } else if (startDate && endDate && endDate < startDate) {
    error = 'La fecha de fin de clases debe ser posterior al comienzo.';
  } else if (rows.length === 0) {
    error = 'Agrega al menos un día y horario.';
  } else {
    for (const r of rows) {
      if (!r.start || !r.end) {
        error = 'Indica la hora de inicio y de fin en todos los horarios.';
        break;
      }
      if (toMinutes(r.end) <= toMinutes(r.start)) {
        error = `En ${r.day}, la hora de fin debe ser posterior a la de inicio.`;
        break;
      }
    }
  }

  if (error) {
    el.courseError.textContent = error;
    el.courseError.hidden = false;
    return;
  }

  const basePayload = {
    name,
    subgroup: $('course-subgroup')?.value || '',
    teacher: ui.mode === 'docente' ? ui.activeTeacher : $('course-teacher')?.value || '',
    substituteTeacher: $('course-substitute-teacher')?.value || '',
    room: $('course-room').value,
    startDate,
    endDate
  };

  const id = $('course-id').value;
  if (id) {
    const first = rows[0];
    store.updateCourse(id, { ...basePayload, day: first.day, start: first.start, end: first.end });
    toast('Clase actualizada');
  } else {
    let lastDay = ui.activeDay;
    rows.forEach((r) => {
      const created = store.addCourse({ ...basePayload, day: r.day, start: r.start, end: r.end });
      lastDay = created.day;
    });
    ui.activeDay = lastDay;
    render();
    toast(rows.length > 1 ? `${rows.length} horarios asignados` : 'Clase asignada');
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
    notes: $('special-notes').value,
    noClasses: Boolean($('special-noclasses')?.checked)
  });
  el.modalSpecial.close();
  toast('Fecha especial agendada');
});

function openPlanModal({ course = '', day = '', date = '', teacher = '' } = {}) {
  el.formPlan.reset();
  if ($('plan-course') && course) $('plan-course').value = course;
  if ($('plan-teacher')) {
    $('plan-teacher').value = teacher || (ui.mode === 'docente' ? ui.activeTeacher : '');
  }
  $('plan-day').value = day || ui.activeDay || '';
  if ($('plan-date') && date) $('plan-date').value = date;
  el.modalPlan.showModal();
  $('plan-title').focus();
}

el.formPlan.addEventListener('submit', (e) => {
  e.preventDefault();
  store.addPlan({
    title: $('plan-title').value,
    teacher: $('plan-teacher').value || (ui.mode === 'docente' ? ui.activeTeacher : ''),
    course: $('plan-course').value,
    day: $('plan-day').value,
    date: $('plan-date').value,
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

/* ------------------------------------------------------------------ */
/* Modal: ficha de estudiante (foto, año, grupo e historial)          */
/* ------------------------------------------------------------------ */
let studentPhotoDraft = '';

function updateStudentPhotoPreview(dataUrl) {
  studentPhotoDraft = dataUrl || '';
  const preview = $('student-photo-preview');
  const removeBtn = $('btn-remove-student-photo');
  if (studentPhotoDraft) {
    preview.innerHTML = `<img src="${studentPhotoDraft}" alt="Vista previa" />`;
    removeBtn.hidden = false;
  } else {
    preview.textContent = '👤';
    removeBtn.hidden = true;
  }
}

function compressPhotoToDataUrl(file, maxSize = 240) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Archivo de imagen inválido'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function createHistoryRowElement(entry = { date: '', text: '' }) {
  const row = document.createElement('div');
  row.className = 'history-editor-row';

  const dateInput = document.createElement('input');
  dateInput.type = 'text';
  dateInput.className = 'history-date-input';
  dateInput.placeholder = 'Fecha / Año';
  dateInput.value = entry.date || '';

  const textInput = document.createElement('textarea');
  textInput.className = 'history-text-input';
  textInput.rows = 3;
  textInput.placeholder = 'Detalle, diagnóstico, reunión o sugerencias...';
  textInput.value = entry.text || '';

  const removeBtn = document.createElement('button');
  removeBtn.type = 'button';
  removeBtn.className = 'icon-btn sm';
  removeBtn.setAttribute('aria-label', 'Quitar registro');
  removeBtn.textContent = '✕';
  removeBtn.addEventListener('click', () => row.remove());

  row.append(dateInput, textInput, removeBtn);
  return row;
}

function renderHistoryEditor(entries = []) {
  const list = $('student-history-list');
  list.innerHTML = '';
  const items = entries.length ? entries : [{ date: String(new Date().getFullYear()), text: '' }];
  items.forEach((entry) => list.appendChild(createHistoryRowElement(entry)));
}

function collectHistoryFromEditor() {
  const rows = [...document.querySelectorAll('#student-history-list .history-editor-row')];
  return rows
    .map((row, idx) => ({
      id: `h_${Date.now()}_${idx}`,
      date: row.querySelector('.history-date-input')?.value.trim() || '',
      text: row.querySelector('.history-text-input')?.value.trim() || ''
    }))
    .filter((entry) => entry.date || entry.text);
}

function openStudentViewModal(studentId) {
  const modal = $('modal-student-view');
  const body = $('student-view-body');
  if (!modal || !body) return;

  const st = store.getState().students.find((item) => item.id === studentId);
  if (!st) return;

  ui.openViewStudentId = studentId;
  $('modal-student-view-title').textContent = st.name;

  const historyRows =
    Array.isArray(st.history) && st.history.length
      ? `<div class="student-history-table">
          ${st.history
            .map(
              (entry) => `
            <div class="student-history-row">
              <div class="student-history-date">${escapeHtml(entry.date || '—')}</div>
              <div class="student-history-text">${escapeHtml(entry.text || '')}</div>
            </div>`
            )
            .join('')}
        </div>`
      : '<p class="empty-line">Sin historial registrado todavía.</p>';

  const teacherNotes = Array.isArray(st.teacherNotes) ? st.teacherNotes : [];
  const notesHtml = `
    <div class="teacher-notes-box" style="border-top:0;padding:0;background:transparent;">
      <div class="teacher-notes-title">Notas del docente</div>
      ${
        teacherNotes.length
          ? `<div class="teacher-notes-list">
              ${teacherNotes
                .map(
                  (n) => `
                <div class="teacher-note-item">
                  <span class="teacher-note-meta">${escapeHtml(n.date || '')}${n.author ? ` · ${escapeHtml(n.author)}` : ''}</span>
                  <span class="teacher-note-text">${escapeHtml(n.text)}</span>
                </div>`
                )
                .join('')}
            </div>`
          : '<p class="empty-line">Todavía no hay notas de docentes.</p>'
      }
      <form class="teacher-note-form" data-add-teacher-note="${st.id}">
        <input type="text" required placeholder="Dejar una nota del docente..." aria-label="Dejar nota para ${escapeHtml(st.name)}" />
        <button type="submit" class="btn btn-primary btn-sm">Guardar nota</button>
      </form>
    </div>`;

  const avatarHtml = st.photo
    ? `<img class="student-view-photo" src="${escapeHtml(st.photo)}" alt="Foto de ${escapeHtml(st.name)}" />`
    : `<div class="student-view-photo student-view-photo-fallback tone-${toneForName(st.course || '')}">${escapeHtml(
        st.name
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0])
          .join('')
          .toUpperCase() || '?'
      )}</div>`;

  const birthFormatted = st.birthDate
    ? st.birthDate.split('-').reverse().join('/')
    : '';

  body.innerHTML = `
    <div class="student-view-header">
      ${avatarHtml}
      <div class="student-view-meta">
        <h3 class="student-view-name">${escapeHtml(st.name)}</h3>
        <div class="student-meta-pills">
          ${birthFormatted ? `<span class="meta-pill">🎂 ${escapeHtml(birthFormatted)}</span>` : ''}
          ${st.year ? `<span class="meta-pill">${escapeHtml(st.year)}</span>` : ''}
          ${st.course ? `<span class="meta-pill meta-pill-group">${escapeHtml(st.course)}</span>` : ''}
          ${st.subgroup ? `<span class="meta-pill meta-pill-group">${escapeHtml(st.subgroup)}</span>` : ''}
          ${st.grade ? `<span class="meta-pill">${escapeHtml(st.grade)}</span>` : ''}
        </div>
        ${st.notes ? `<p class="student-view-notes">${escapeHtml(st.notes)}</p>` : ''}
      </div>
    </div>
    <div class="student-view-section">
      <div class="teacher-notes-title">Equipo / Subgrupo</div>
      <form class="teacher-note-form" data-set-student-subgroup="${st.id}">
        <input type="text" value="${escapeHtml(st.subgroup || '')}" placeholder="Ej: Equipo 1, Equipo 2..." aria-label="Equipo de ${escapeHtml(st.name)}" />
        <button type="submit" class="btn btn-secondary btn-sm">Guardar equipo</button>
      </form>
    </div>
    <div class="student-view-section">
      <div class="teacher-notes-title">Historial</div>
      ${historyRows}
    </div>
    ${notesHtml}
  `;

  if (!modal.open) modal.showModal();
}

$('modal-student-view')?.addEventListener('close', () => {
  ui.openViewStudentId = null;
});

function openStudentModal({ studentId = null, defaultCourse = '', defaultYear = '' } = {}) {
  el.formStudent.reset();
  el.studentError.hidden = true;
  $('student-photo-input').value = '';

  const thisYear = String(new Date().getFullYear());
  if (studentId) {
    const st = store.getState().students.find((item) => item.id === studentId);
    if (!st) return;
    $('modal-student-title').textContent = 'Editar ficha del estudiante';
    $('student-id').value = st.id;
    $('student-name').value = st.name;
    $('student-birthdate').value = st.birthDate || '';
    $('student-year').value = st.year || thisYear;
    $('student-course').value = st.course || '';
    if ($('student-subgroup')) $('student-subgroup').value = st.subgroup || '';
    $('student-grade').value = st.grade || '';
    $('student-notes').value = st.notes || '';
    updateStudentPhotoPreview(st.photo || '');
    renderHistoryEditor(st.history || []);
  } else {
    $('modal-student-title').textContent = 'Nueva ficha de estudiante';
    $('student-id').value = '';
    $('student-year').value = defaultYear || el.filterStudentYear.value || thisYear;
    $('student-course').value = defaultCourse || el.filterStudentGroup.value || '';
    updateStudentPhotoPreview('');
    renderHistoryEditor([{ date: $('student-year').value, text: '' }]);
  }

  el.modalStudent.showModal();
  $('student-name').focus();
}

$('btn-upload-student-photo').addEventListener('click', () => {
  $('student-photo-input').click();
});

$('btn-remove-student-photo').addEventListener('click', () => {
  $('student-photo-input').value = '';
  updateStudentPhotoPreview('');
});

$('student-photo-input').addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const dataUrl = await compressPhotoToDataUrl(file);
    updateStudentPhotoPreview(dataUrl);
  } catch {
    toast('No se pudo cargar la foto');
  }
});

$('btn-add-history-entry').addEventListener('click', () => {
  const list = $('student-history-list');
  const row = createHistoryRowElement({ date: $('student-year').value || '', text: '' });
  list.appendChild(row);
  row.querySelector('.history-date-input')?.focus();
});

el.formStudent.addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('student-name').value.trim();
  const course = $('student-course').value.trim();
  if (!name) {
    el.studentError.textContent = 'Ingresa el nombre del estudiante.';
    el.studentError.hidden = false;
    return;
  }
  if (!course) {
    el.studentError.textContent = 'Elige o escribe un grupo.';
    el.studentError.hidden = false;
    return;
  }

  const payload = {
    name,
    birthDate: $('student-birthdate').value,
    year: $('student-year').value,
    course,
    subgroup: $('student-subgroup')?.value || '',
    grade: $('student-grade').value,
    notes: $('student-notes').value,
    photo: studentPhotoDraft,
    history: collectHistoryFromEditor()
  };

  const existingId = $('student-id').value;
  if (existingId) {
    store.updateStudent(existingId, payload);
    toast('Ficha actualizada');
  } else {
    store.addStudent(payload);
    toast('Ficha creada');
  }
  el.modalStudent.close();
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
$('btn-new-student').addEventListener('click', () => openStudentModal());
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
el.filterWeekDay?.addEventListener('change', (e) => {
  ui.activeDay = e.target.value;
  render();
});
el.filterWeekTeacher?.addEventListener('change', () => render());
el.filterWeekRoom?.addEventListener('change', () => render());
el.filterPlanTeacher.addEventListener('change', () => render());
el.filterPlanDay.addEventListener('change', () => render());
el.filterPlanCourse.addEventListener('change', () => render());
el.filterStudentYear.addEventListener('change', () => render());
el.filterStudentGroup.addEventListener('change', () => render());
el.filterResourceCat.addEventListener('change', () => render());

el.activeTeacherSelect?.addEventListener('change', (e) => {
  ui.activeTeacher = e.target.value;
  try {
    localStorage.setItem(ACTIVE_TEACHER_STORAGE_KEY, ui.activeTeacher);
  } catch {
    /* modo privado */
  }
  render();
});

$('btn-add-teacher')?.addEventListener('click', () => {
  const name = prompt('Nombre del docente (ej: Prof. Ana):');
  if (!name?.trim()) return;
  const added = store.addTeacher(name);
  if (added) {
    ui.activeTeacher = added;
    try {
      localStorage.setItem(ACTIVE_TEACHER_STORAGE_KEY, added);
    } catch {
      /* modo privado */
    }
    render();
    toast(`Docente activo: ${added}`);
  }
});

/* ------------------------------------------------------------------ */
/* Delegación de eventos                                              */
/* ------------------------------------------------------------------ */
function openClusterModal(idsCsv, dateIso = '') {
  if (!el.modalCluster || !el.clusterBody) return;
  const ids = String(idsCsv || '').split(',').filter(Boolean);
  const state = store.getState();
  const { byCourseId } = detectScheduleConflicts(state.courses || []);
  const courses = ids
    .map((id) => state.courses.find((c) => c.id === id))
    .filter(Boolean)
    .sort((a, b) => toMinutes(a.start) - toMinutes(b.start));

  $('modal-cluster-title').textContent = `${courses.length} clases simultáneas`;
  $('modal-cluster-sub').textContent = courses[0]
    ? `${courses[0].day} · Toca una clase para abrir su detalle`
    : '';

  el.clusterBody.innerHTML = courses
    .map((c) => {
      const conflicts = byCourseId.get(c.id) || [];
      const hasConflict = conflicts.length > 0;
      const titleLabel = c.subgroup ? `${c.name} · ${c.subgroup}` : c.name;
      const teacher = c.substituteTeacher ? `🔄 ${c.substituteTeacher}` : c.teacher ? `👩‍🏫 ${c.teacher}` : 'Sin docente';
      return `
      <button type="button" class="cluster-card tone-${toneForName(c.name)} ${hasConflict ? 'is-conflict' : ''}" data-open-course="${c.id}" data-course-date="${escapeHtml(dateIso)}">
        <div class="cluster-card-top">
          <strong>${hasConflict ? '⚠️ ' : ''}${escapeHtml(titleLabel)}</strong>
          <span>${c.start}–${c.end}</span>
        </div>
        <div class="cluster-card-meta">${escapeHtml(teacher)}${c.room ? ` · 📍 ${escapeHtml(c.room)}` : ''}</div>
        ${hasConflict ? `<div class="cluster-card-warn">${escapeHtml(conflicts[0])}</div>` : ''}
      </button>`;
    })
    .join('');

  el.modalCluster.showModal();
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('button');
  if (!t) return;
  const d = t.dataset;
  const isDocente = ui.mode === 'docente';

  if (d.calMode) {
    ui.calendarMode = d.calMode;
    render();
  } else if (d.pickGroup !== undefined) {
    $('course-name').value = d.pickGroup;
    const existing = store.getState().courses.find((c) => c.name === d.pickGroup);
    if (existing) {
      if ($('course-room') && existing.room && !$('course-room').value.trim()) {
        $('course-room').value = existing.room;
      }
      if ($('course-teacher') && existing.teacher && !$('course-teacher').value.trim()) {
        $('course-teacher').value = existing.teacher;
      }
    }
    renderCourseQuickChips();
  } else if (d.pickSubgroup !== undefined) {
    if ($('course-subgroup')) $('course-subgroup').value = d.pickSubgroup;
    renderCourseQuickChips();
  } else if (d.pickTeacher !== undefined) {
    if ($('course-teacher')) $('course-teacher').value = d.pickTeacher;
    renderCourseQuickChips();
  } else if (d.toggleQuickDay) {
    const list = $('course-schedules-list');
    if (list) {
      const rows = [...list.querySelectorAll('.schedule-row')];
      const existingRow = rows.find((r) => r.querySelector('.schedule-day-input')?.value === d.toggleQuickDay);
      if (existingRow) {
        if (rows.length > 1) existingRow.remove();
      } else {
        const refRow = rows[rows.length - 1];
        const start = refRow?.querySelector('.schedule-start-input')?.value || '08:00';
        const end = refRow?.querySelector('.schedule-end-input')?.value || '09:00';
        list.appendChild(createScheduleRowElement({ day: d.toggleQuickDay, start, end }, true));
      }
      renderCourseQuickChips();
    }
  } else if (d.pickTimeStart) {
    const rows = [...document.querySelectorAll('#course-schedules-list .schedule-row')];
    rows.forEach((r) => {
      const sIn = r.querySelector('.schedule-start-input');
      const eIn = r.querySelector('.schedule-end-input');
      if (sIn) sIn.value = d.pickTimeStart;
      if (eIn) eIn.value = d.pickTimeEnd;
    });
    renderCourseQuickChips();
  } else if (d.openCluster) {
    openClusterModal(d.openCluster, d.courseDate || '');
  } else if (d.openCourse) {
    if (el.modalCluster?.open) el.modalCluster.close();
    openDrawer(d.openCourse, d.courseDate || '');
  } else if (d.planForCourse) {
    const course = store.getState().courses.find((c) => c.id === d.planForCourse);
    closeDrawer();
    if (course) {
      openPlanModal({
        course: course.name,
        day: course.day,
        date: d.planDate || '',
        teacher: course.teacher || (ui.mode === 'docente' ? ui.activeTeacher : '')
      });
    }
  } else if (d.viewStudent) openStudentViewModal(d.viewStudent);
  else if (d.slotDay) openCourseModal({ day: d.slotDay, hour: Number(d.slotHour), teacher: d.slotTeacher || '' });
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
  } else if (d.assignClassGroup) {
    if (el.modalTeams?.open) el.modalTeams.close();
    openCourseModal({ group: d.assignClassGroup, subgroup: d.assignClassSubgroup || '' });
  } else if (d.manageTeamsGroup) {
    openTeamsModal(d.manageTeamsGroup);
  } else if (d.setStudentTeam) {
    store.updateStudent(d.setStudentTeam, { subgroup: d.teamVal || '' });
  } else if (d.autoSplitTeams) {
    const t1 = $('team-name-1')?.value.trim() || 'Equipo 1';
    const t2 = $('team-name-2')?.value.trim() || 'Equipo 2';
    store.splitGroupIntoTeams(d.autoSplitTeams, t1, t2);
    toast(`Estudiantes repartidos entre ${t1} y ${t2}`);
  } else if (d.clearTeams) {
    store.clearGroupSubgroups(d.clearTeams);
    toast('Equipos limpiados');
  } else if (d.deleteCourse) {
    const course = store.getState().courses.find((c) => c.id === d.deleteCourse);
    if (course && confirm(`¿Eliminar la clase "${course.name}"?`)) {
      closeDrawer();
      store.deleteCourse(course.id);
      toast('Clase eliminada');
    }
  } else if (d.removeKit) store.removeKit(d.removeKit, d.kitId);
  else if (d.cyclePlan) {
    const next = store.cyclePlanStatus(d.cyclePlan);
    if (next) toast(`Planificación: ${next.emoji} ${next.label}`);
  } else if (isDocente) return;
  else if (d.deleteSpecial) {
    if (confirm('¿Eliminar esta fecha especial?')) {
      store.deleteSpecial(d.deleteSpecial);
      toast('Fecha eliminada');
    }
  } else if (d.cyclePlan) {
    const next = store.cyclePlanStatus(d.cyclePlan);
    if (next) toast(`Planificación: ${next.emoji} ${next.label}`);
  } else if (d.approvePlan) {
    const form = t.closest('form');
    const feedback = form?.querySelector('input')?.value || '';
    store.reviewPlan(d.approvePlan, { adminReview: 'approved', adminFeedback: feedback });
    toast('Planificación aprobada');
  } else if (d.deletePlan) {
    if (confirm('¿Eliminar esta planificación?')) {
      store.deletePlan(d.deletePlan);
      toast('Planificación eliminada');
    }
  } else if (d.editStudent) {
    openStudentModal({ studentId: d.editStudent });
  } else if (d.newStudentGroup) {
    openStudentModal({ defaultCourse: d.newStudentGroup });
  } else if (d.deleteTeacherNote) {
    store.deleteTeacherNote(d.deleteTeacherNote, d.noteId);
    toast('Nota quitada');
  } else if (d.deleteUser) {
    if (store.deleteUser(d.deleteUser)) {
      renderUsersList();
      toast('Usuario eliminado');
    } else {
      toast('Debe quedar al menos un usuario Administrativo');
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

function getGroupTeamNames(groupName, state) {
  const fromCourses = (state.courses || [])
    .filter((c) => c.name === groupName && c.subgroup)
    .map((c) => c.subgroup);
  const fromStudents = (state.students || [])
    .filter((st) => st.course === groupName && st.subgroup)
    .map((st) => st.subgroup);
  const unique = [...new Set([...fromCourses, ...fromStudents])];
  return [unique[0] || 'Equipo 1', unique[1] || 'Equipo 2'];
}

function renderTeamsModal(groupName, state = store.getState()) {
  if (!el.teamsBody) return;
  const [defaultT1, defaultT2] = getGroupTeamNames(groupName, state);
  const t1 = $('team-name-1')?.dataset.group === groupName ? ($('team-name-1').value.trim() || 'Equipo 1') : defaultT1;
  const t2 = $('team-name-2')?.dataset.group === groupName ? ($('team-name-2').value.trim() || 'Equipo 2') : defaultT2;

  const students = (state.students || []).filter((st) => st.course === groupName);
  const count1 = students.filter((st) => st.subgroup === t1).length;
  const count2 = students.filter((st) => st.subgroup === t2).length;
  const countNone = students.filter((st) => !st.subgroup).length;

  $('modal-teams-title').textContent = `Equipos · ${groupName}`;
  $('modal-teams-sub').textContent = `${students.length} estudiante${students.length === 1 ? '' : 's'} en el grupo`;

  el.teamsBody.innerHTML = `
    <div class="teams-config">
      <div class="teams-names-row">
        <label class="field">
          <span>Nombre subgrupo 1</span>
          <input id="team-name-1" type="text" value="${escapeHtml(t1)}" data-group="${escapeHtml(groupName)}" placeholder="Equipo 1" />
        </label>
        <label class="field">
          <span>Nombre subgrupo 2</span>
          <input id="team-name-2" type="text" value="${escapeHtml(t2)}" data-group="${escapeHtml(groupName)}" placeholder="Equipo 2" />
        </label>
      </div>
      <div class="teams-actions-row">
        <button type="button" class="btn btn-primary btn-sm" data-auto-split-teams="${escapeHtml(groupName)}" ${students.length === 0 ? 'disabled' : ''}>⚡ Repartir mitad y mitad</button>
        <button type="button" class="btn btn-secondary btn-sm" data-clear-teams="${escapeHtml(groupName)}" ${students.length === 0 ? 'disabled' : ''}>↺ Quitar equipos</button>
        <button type="button" class="btn btn-secondary btn-sm" data-assign-class-group="${escapeHtml(groupName)}" data-assign-class-subgroup="${escapeHtml(t1)}">＋ Clase ${escapeHtml(t1)}</button>
        <button type="button" class="btn btn-secondary btn-sm" data-assign-class-group="${escapeHtml(groupName)}" data-assign-class-subgroup="${escapeHtml(t2)}">＋ Clase ${escapeHtml(t2)}</button>
      </div>
      <div class="teams-summary-pills">
        <span class="count-pill is-ok">${escapeHtml(t1)}: ${count1}</span>
        <span class="count-pill is-warn">${escapeHtml(t2)}: ${count2}</span>
        <span class="count-pill">Sin equipo: ${countNone}</span>
      </div>
    </div>

    ${
      students.length
        ? `<ul class="teams-student-list">
            ${students
              .map(
                (st) => `
              <li class="teams-student-row">
                <span class="teams-student-name">${escapeHtml(st.name)}</span>
                <div class="teams-toggle-group" role="group" aria-label="Asignar equipo a ${escapeHtml(st.name)}">
                  <button type="button" class="team-btn ${st.subgroup === t1 ? 'is-team1' : ''}" data-set-student-team="${st.id}" data-team-val="${escapeHtml(t1)}">${escapeHtml(t1)}</button>
                  <button type="button" class="team-btn ${st.subgroup === t2 ? 'is-team2' : ''}" data-set-student-team="${st.id}" data-team-val="${escapeHtml(t2)}">${escapeHtml(t2)}</button>
                  <button type="button" class="team-btn ${!st.subgroup ? 'is-none' : ''}" data-set-student-team="${st.id}" data-team-val="">Sin equipo</button>
                </div>
              </li>`
              )
              .join('')}
          </ul>`
        : '<p class="empty-line">Este grupo todavía no tiene estudiantes cargados. Agrega nombres abajo para repartirlos entre Equipo 1 y Equipo 2.</p>'
    }

    <form class="inline-form" data-add-student-team-form="${escapeHtml(groupName)}">
      <input type="text" required placeholder="Agregar nombre de estudiante a ${escapeHtml(groupName)}..." aria-label="Agregar estudiante" />
      <button type="submit" class="btn btn-secondary btn-sm">＋ Agregar</button>
    </form>
  `;
}

function openTeamsModal(groupName) {
  if (!el.modalTeams) return;
  ui.openTeamsGroup = groupName;
  renderTeamsModal(groupName, store.getState());
  if (!el.modalTeams.open) el.modalTeams.showModal();
}

el.modalTeams?.addEventListener('close', () => {
  ui.openTeamsGroup = null;
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset?.reviewPlanForm) {
    e.preventDefault();
    const feedback = form.querySelector('input')?.value || '';
    store.reviewPlan(form.dataset.reviewPlanForm, {
      adminReview: feedback.trim() ? 'changes_requested' : 'pending',
      adminFeedback: feedback
    });
    toast('Observación guardada');
    return;
  }
  if (form.dataset?.addStudentTeamForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    const name = input.value.trim();
    if (!name) return;
    store.addStudent({ name, course: form.dataset.addStudentTeamForm });
    toast('Estudiante agregado');
    requestAnimationFrame(() => {
      document.querySelector(`[data-add-student-team-form="${form.dataset.addStudentTeamForm}"] input`)?.focus();
    });
    return;
  }
  if (form.dataset?.setStudentSubgroup) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.updateStudent(form.dataset.setStudentSubgroup, { subgroup: input.value });
    if (ui.openViewStudentId === form.dataset.setStudentSubgroup) {
      openStudentViewModal(ui.openViewStudentId);
    }
    toast('Equipo actualizado');
    return;
  }
  if (form.dataset?.addTeacherNote) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addTeacherNote(form.dataset.addTeacherNote, {
      author: ui.mode === 'docente' ? ui.activeTeacher || 'Docente' : 'Administrativo',
      text: input.value
    });
    if (ui.openViewStudentId === form.dataset.addTeacherNote) {
      openStudentViewModal(ui.openViewStudentId);
    }
    toast('Nota guardada');
    return;
  }
  if (form.dataset?.addKitForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addKit(form.dataset.addKitForm, input.value);
    toast('Material agregado');
    requestAnimationFrame(() => {
      document.querySelector(`[data-add-kit-form="${form.dataset.addKitForm}"] input`)?.focus();
    });
    return;
  }
  if (ui.mode === 'docente') return; else if (form.dataset?.addStudentForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    store.addStudent({
      name: input.value,
      course: form.dataset.addStudentForm,
      year: el.filterStudentYear.value || String(new Date().getFullYear())
    });
    toast('Estudiante agregado');
    requestAnimationFrame(() => {
      document.querySelector(`[data-add-student-form="${form.dataset.addStudentForm}"] input`)?.focus();
    });
  }
});

/* ------------------------------------------------------------------ */
/* Sincronización en vivo entre pestañas (Docente <-> Administrativo) */
/* ------------------------------------------------------------------ */
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY) {
    if (store.syncFromStorage()) {
      toast('Datos sincronizados');
    }
  }
});

window.addEventListener('focus', () => {
  store.syncFromStorage();
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    store.syncFromStorage();
  }
});

/* ------------------------------------------------------------------ */
/* Inicio                                                             */
/* ------------------------------------------------------------------ */
initTheme();
if (requireSession()) {
  initSidebar();
  setView(ui.view);
  render();
  setInterval(() => render(), 60_000);
}
