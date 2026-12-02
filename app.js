const STORAGE_KEY = 'planificar_agenda_v1';

const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
const DAY_TO_RRULE = {
  'Lunes': 'MO',
  'Martes': 'TU',
  'Miércoles': 'WE',
  'Jueves': 'TH',
  'Viernes': 'FR'
};
const DAY_TO_JS_INDEX = {
  'Lunes': 1,
  'Martes': 2,
  'Miércoles': 3,
  'Jueves': 4,
  'Viernes': 5
};

const PROJECT_STATUSES = [
  { id: 'armado', label: '🔧 En armado', badgeClass: 'badge-armado' },
  { id: 'programacion', label: '💻 En programación', badgeClass: 'badge-programacion' },
  { id: 'terminado', label: '✅ Terminado (falta entregar)', badgeClass: 'badge-terminado' },
  { id: 'entregado', label: '🏆 Entregado / Evaluado', badgeClass: 'badge-entregado' }
];

const DEFAULT_DATA = {
  courses: [
    {
      id: 'c1',
      name: 'Micro:bit 4to',
      day: 'Lunes',
      start: '08:30',
      end: '10:00',
      room: 'Lab. Robótica 1',
      project: 'Semáforo inteligente con sensores',
      present: 18,
      total: 20,
      progress: 65,
      status: 'programacion',
      kits: [
        { id: 'k1', name: '10 Placas Micro:bit v2 + cables USB', ready: true },
        { id: 'k2', name: 'LEDs RGB y resistencias 220Ω', ready: true },
        { id: 'k3', name: 'Portapilas AAA (20 unidades)', ready: false }
      ]
    },
    {
      id: 'c2',
      name: 'Micro:bit 5to',
      day: 'Martes',
      start: '10:15',
      end: '11:45',
      room: 'Aula Maker',
      project: 'Estación meteorológica escolar',
      present: 21,
      total: 22,
      progress: 80,
      status: 'terminado',
      kits: [
        { id: 'k4', name: 'Sensores de temperatura y humedad DHT11', ready: true },
        { id: 'k5', name: 'Soportes impresos en 3D', ready: true }
      ]
    },
    {
      id: 'c3',
      name: 'Arduino & Sensores 6to',
      day: 'Miércoles',
      start: '13:30',
      end: '15:00',
      room: 'Lab. Electrónica',
      project: 'Brazo robótico con servomotores',
      present: 16,
      total: 18,
      progress: 45,
      status: 'armado',
      kits: [
        { id: 'k6', name: '8 Kits Arduino Uno + Protoboard', ready: true },
        { id: 'k7', name: 'Servomotores SG90 (24 unidades)', ready: false },
        { id: 'k8', name: 'Piezas articuladas impresión 3D', ready: false }
      ]
    },
    {
      id: 'c4',
      name: 'Robótica LEGO 3ero',
      day: 'Jueves',
      start: '09:00',
      end: '10:30',
      room: 'Taller Creativo',
      project: 'Vehículo seguidor de línea',
      present: 19,
      total: 19,
      progress: 100,
      status: 'entregado',
      kits: [
        { id: 'k9', name: '6 Sets LEGO Spike / WeDo cargados', ready: true },
        { id: 'k10', name: 'Pista de cinta negra para pruebas', ready: true }
      ]
    },
    {
      id: 'c5',
      name: 'Club de Programación',
      day: 'Viernes',
      start: '14:00',
      end: '15:30',
      room: 'Sala Informática 2',
      project: 'Videojuego educativo en Scratch / Python',
      present: 14,
      total: 16,
      progress: 55,
      status: 'programacion',
      kits: [
        { id: 'k11', name: 'Notebooks Ceibal verificadas', ready: true },
        { id: 'k12', name: 'Placas Makey Makey para controles', ready: false }
      ]
    }
  ],
  specials: [
    {
      id: 's1',
      title: 'Muestra Anual de Robótica y Programación',
      type: 'Muestra anual',
      course: 'Todos los grupos',
      date: '2026-12-11',
      time: '15:00',
      location: 'Salón de Actos',
      notes: 'Presentación de proyectos de Micro:bit, Arduino y LEGO frente a familias.'
    },
    {
      id: 's2',
      title: 'Entrega Final: Brazo Robótico',
      type: 'Entrega final',
      course: 'Arduino & Sensores 6to',
      date: '2026-12-09',
      time: '13:30',
      location: 'Lab. Electrónica',
      notes: 'Evaluación de armado mecánico y rutina de movimientos.'
    }
  ]
};

let state = loadState();
let activeTab = 'horario';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.courses) && Array.isArray(parsed.specials)) {
        return parsed;
      }
    }
  } catch (e) {
    console.warn('No se pudo leer localStorage:', e);
  }
  return structuredClone(DEFAULT_DATA);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('No se pudo guardar localStorage:', e);
  }
}

function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => toast.classList.remove('show'), 2600);
}

function getStatusMeta(statusId) {
  return PROJECT_STATUSES.find((s) => s.id === statusId) || PROJECT_STATUSES[0];
}

function cycleStatus(courseId) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  const idx = PROJECT_STATUSES.findIndex((s) => s.id === course.status);
  const next = PROJECT_STATUSES[(idx + 1) % PROJECT_STATUSES.length];
  course.status = next.id;
  saveState();
  renderAll();
  showToast(`${course.name}: ${next.label}`);
}

function setStatus(courseId, statusId) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  course.status = statusId;
  saveState();
  renderAll();
  showToast(`${course.name}: ${getStatusMeta(statusId).label}`);
}

function adjustAttendance(courseId, delta) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  course.present = Math.max(0, Math.min(course.total, course.present + delta));
  saveState();
  renderAll();
}

function adjustProgress(courseId, delta) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  course.progress = Math.max(0, Math.min(100, course.progress + delta));
  saveState();
  renderAll();
}

function toggleKit(courseId, kitId) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  const kit = course.kits.find((k) => k.id === kitId);
  if (!kit) return;
  kit.ready = !kit.ready;
  saveState();
  renderAll();
}

function addKitItem(courseId, name) {
  const trimmed = name.trim();
  if (!trimmed) return;
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  course.kits.push({
    id: 'k_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    name: trimmed,
    ready: false
  });
  saveState();
  renderAll();
  showToast('Material agregado al checklist');
}

function removeKitItem(courseId, kitId) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  course.kits = course.kits.filter((k) => k.id !== kitId);
  saveState();
  renderAll();
}

function deleteCourse(courseId) {
  const course = state.courses.find((c) => c.id === courseId);
  if (!course) return;
  state.courses = state.courses.filter((c) => c.id !== courseId);
  saveState();
  renderAll();
  showToast(`Curso "${course.name}" eliminado`);
}

function deleteSpecial(specialId) {
  state.specials = state.specials.filter((s) => s.id !== specialId);
  saveState();
  renderAll();
  showToast('Fecha especial eliminada');
}

function renderSummary() {
  const totalCourses = state.courses.length;
  document.getElementById('stat-courses').textContent = totalCourses;

  const avgAttendance = totalCourses
    ? Math.round(
        state.courses.reduce((acc, c) => acc + (c.total > 0 ? (c.present / c.total) * 100 : 0), 0) /
          totalCourses
      )
    : 0;
  document.getElementById('stat-attendance').textContent = `${avgAttendance}%`;

  const allKits = state.courses.flatMap((c) => c.kits || []);
  const readyKits = allKits.filter((k) => k.ready).length;
  document.getElementById('stat-kits').textContent = `${readyKits} / ${allKits.length}`;

  document.getElementById('stat-specials').textContent = state.specials.length;
}

function renderWeekGrid() {
  const container = document.getElementById('week-grid');
  container.innerHTML = '';

  DAYS.forEach((day) => {
    const dayCourses = state.courses
      .filter((c) => c.day === day)
      .sort((a, b) => a.start.localeCompare(b.start));

    const col = document.createElement('div');
    col.className = 'day-column';

    const header = document.createElement('div');
    header.className = 'day-header';
    header.innerHTML = `
      <span class="day-title">${day}</span>
      <span class="day-count">${dayCourses.length}</span>
    `;
    col.appendChild(header);

    const cardsWrap = document.createElement('div');
    cardsWrap.className = 'day-cards';

    if (dayCourses.length === 0) {
      cardsWrap.innerHTML = '<div class="empty-day">Sin clases asignadas</div>';
    } else {
      dayCourses.forEach((course) => {
        const statusMeta = getStatusMeta(course.status);
        const kits = course.kits || [];
        const readyCount = kits.filter((k) => k.ready).length;
        const kitsOk = kits.length > 0 && readyCount === kits.length;

        const card = document.createElement('article');
        card.className = 'course-card';
        card.innerHTML = `
          <div class="course-top">
            <div>
              <div class="course-time">${course.start} – ${course.end}</div>
              <h3 class="course-name">${escapeHtml(course.name)}</h3>
              <div class="course-room">📍 ${escapeHtml(course.room)}</div>
            </div>
            <div class="course-actions">
              <button class="btn-icon" data-edit-course="${course.id}" title="Editar curso" aria-label="Editar curso">✏️</button>
              <button class="btn-icon" data-delete-course="${course.id}" title="Eliminar curso" aria-label="Eliminar curso">🗑️</button>
            </div>
          </div>

          <div class="attendance-row">
            <span>👥 Asistencia</span>
            <div class="stepper">
              <button type="button" data-att-dec="${course.id}" aria-label="Restar presente">−</button>
              <strong>${course.present}/${course.total}</strong>
              <button type="button" data-att-inc="${course.id}" aria-label="Sumar presente">+</button>
            </div>
          </div>

          <div class="progress-block">
            <div class="progress-meta">
              <span>Avance</span>
              <div class="stepper">
                <button type="button" data-prog-dec="${course.id}" aria-label="Bajar avance">−</button>
                <strong>${course.progress}%</strong>
                <button type="button" data-prog-inc="${course.id}" aria-label="Subir avance">+</button>
              </div>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width: ${course.progress}%"></div>
            </div>
          </div>

          <div class="card-badges">
            <button type="button" class="badge ${statusMeta.badgeClass} status-cycle-btn" data-cycle-status="${course.id}" title="Clic para cambiar estado">
              ${statusMeta.label}
            </button>
            <span class="badge ${kitsOk ? 'badge-kits-ok' : 'badge-kits-pending'}">
              🧰 ${readyCount}/${kits.length} kits
            </span>
          </div>
        `;
        cardsWrap.appendChild(card);
      });
    }

    col.appendChild(cardsWrap);
    container.appendChild(col);
  });
}

function renderProjects() {
  const container = document.getElementById('projects-list');
  container.innerHTML = '';

  if (state.courses.length === 0) {
    container.innerHTML = '<div class="empty-day">Agrega un curso para gestionar sus proyectos y entregas.</div>';
    return;
  }

  state.courses.forEach((course) => {
    const card = document.createElement('article');
    card.className = 'project-card';

    const optionsHtml = PROJECT_STATUSES.map(
      (st) => `
      <button
        type="button"
        class="status-pill ${course.status === st.id ? 'selected' : ''}"
        data-set-status="${course.id}"
        data-status-val="${st.id}">
        ${st.label}
      </button>
    `
    ).join('');

    card.innerHTML = `
      <div class="project-header">
        <div>
          <h3 class="project-title">${escapeHtml(course.name)}</h3>
          <div class="project-sub">${course.day} ${course.start} · ${escapeHtml(course.room)}</div>
        </div>
        <span class="day-count">${course.progress}%</span>
      </div>
      <div><strong>Proyecto:</strong> ${escapeHtml(course.project || 'Sin título definido')}</div>
      <div class="status-options">${optionsHtml}</div>
    `;
    container.appendChild(card);
  });
}

function renderKits() {
  const container = document.getElementById('kits-list');
  const onlyPending = document.getElementById('filter-pending-kits').checked;
  container.innerHTML = '';

  if (state.courses.length === 0) {
    container.innerHTML = '<div class="empty-day">Agrega un curso para armar su checklist de kits y materiales.</div>';
    return;
  }

  state.courses.forEach((course) => {
    const kits = (course.kits || []).filter((k) => (!onlyPending ? true : !k.ready));
    const totalCount = (course.kits || []).length;
    const readyCount = (course.kits || []).filter((k) => k.ready).length;

    const card = document.createElement('article');
    card.className = 'kit-card';

    const itemsHtml =
      kits.length === 0
        ? `<li class="empty-day" style="padding: 12px;">${
            onlyPending ? '¡Todos los materiales están listos! ✅' : 'Sin materiales cargados aún.'
          }</li>`
        : kits
            .map(
              (k) => `
          <li class="kit-item ${k.ready ? 'checked' : ''}">
            <label>
              <input type="checkbox" ${k.ready ? 'checked' : ''} data-toggle-kit="${course.id}" data-kit-id="${k.id}" />
              <span>${escapeHtml(k.name)}</span>
            </label>
            <button type="button" class="btn-icon" data-remove-kit="${course.id}" data-kit-id="${k.id}" title="Quitar">✕</button>
          </li>
        `
            )
            .join('');

    card.innerHTML = `
      <div class="project-header">
        <div>
          <h3 class="project-title">${escapeHtml(course.name)}</h3>
          <div class="project-sub">${course.day} ${course.start} · ${escapeHtml(course.room)}</div>
        </div>
        <span class="badge ${readyCount === totalCount && totalCount > 0 ? 'badge-kits-ok' : 'badge-kits-pending'}">
          ${readyCount}/${totalCount} listos
        </span>
      </div>
      <ul class="kit-items">${itemsHtml}</ul>
      <form class="kit-add-form" data-add-kit-form="${course.id}">
        <input type="text" placeholder="Agregar componente (ej: Arduino, sensor, 3D)..." required />
        <button type="submit" class="btn btn-secondary">Agregar</button>
      </form>
    `;
    container.appendChild(card);
  });
}

function renderSpecials() {
  const container = document.getElementById('specials-list');
  container.innerHTML = '';

  const sorted = [...state.specials].sort((a, b) => a.date.localeCompare(b.date));

  if (sorted.length === 0) {
    container.innerHTML = '<div class="empty-day">No hay fechas especiales agendadas todavía.</div>';
    return;
  }

  sorted.forEach((sp) => {
    const card = document.createElement('article');
    card.className = 'special-card';
    card.innerHTML = `
      <div class="special-top">
        <div>
          <div class="special-date">⭐ ${formatDateUy(sp.date)} · ${sp.time}</div>
          <h3 class="project-title" style="margin-top: 4px;">${escapeHtml(sp.title)}</h3>
        </div>
        <button type="button" class="btn-icon" data-delete-special="${sp.id}" title="Eliminar fecha">🗑️</button>
      </div>
      <div class="card-badges">
        <span class="badge badge-programacion">${escapeHtml(sp.type)}</span>
        ${sp.course ? `<span class="badge badge-kits-pending">👥 ${escapeHtml(sp.course)}</span>` : ''}
        ${sp.location ? `<span class="badge badge-kits-pending">📍 ${escapeHtml(sp.location)}</span>` : ''}
      </div>
      ${sp.notes ? `<p class="special-notes">${escapeHtml(sp.notes)}</p>` : ''}
    `;
    container.appendChild(card);
  });
}

function renderAll() {
  renderSummary();
  renderWeekGrid();
  renderProjects();
  renderKits();
  renderSpecials();
}

function formatDateUy(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/* Modal Course */
function openCourseModal(courseId = null) {
  const modal = document.getElementById('modal-course');
  const title = document.getElementById('modal-course-title');
  const form = document.getElementById('form-course');
  form.reset();

  if (courseId) {
    const c = state.courses.find((item) => item.id === courseId);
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
    document.getElementById('course-progress-val').textContent = c.progress;
    document.getElementById('course-status').value = c.status;
  } else {
    title.textContent = 'Nuevo Curso';
    document.getElementById('course-id').value = '';
    document.getElementById('course-progress-val').textContent = '40';
  }
  modal.showModal();
}

/* Export .ics for Google Calendar */
function nextDateForWeekday(jsDayIndex) {
  const now = new Date();
  const diff = (jsDayIndex + 7 - now.getDay()) % 7;
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + diff);
  return target;
}

function toIcsLocalDateTime(dateObj, timeStr) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  const [hh, mm] = timeStr.split(':');
  return `${y}${m}${d}T${hh}${mm}00`;
}

function toIcsUtcStamp() {
  return new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
}

function escapeIcsText(text) {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function exportIcs() {
  const stamp = toIcsUtcStamp();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Planificar//Agenda Docente Uruguay//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Planificar - Agenda Docente',
    'X-WR-TIMEZONE:America/Montevideo'
  ];

  state.courses.forEach((course) => {
    const targetDate = nextDateForWeekday(DAY_TO_JS_INDEX[course.day] ?? 1);
    const dtStart = toIcsLocalDateTime(targetDate, course.start);
    const dtEnd = toIcsLocalDateTime(targetDate, course.end);
    const rruleDay = DAY_TO_RRULE[course.day] || 'MO';
    const statusLabel = getStatusMeta(course.status).label;
    const kitsDesc = (course.kits || [])
      .map((k) => `${k.ready ? '[x]' : '[ ]'} ${k.name}`)
      .join('\\n');

    const desc = [
      `Proyecto: ${course.project || 'Sin definir'}`,
      `Estado: ${statusLabel}`,
      `Asistencia: ${course.present}/${course.total} | Avance: ${course.progress}%`,
      kitsDesc ? `Kits:\\n${kitsDesc}` : ''
    ]
      .filter(Boolean)
      .join('\\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:planificar-course-${course.id}@programacion-uruguay`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Montevideo:${dtStart}`,
      `DTEND;TZID=America/Montevideo:${dtEnd}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${rruleDay}`,
      `SUMMARY:${escapeIcsText(course.name)}`,
      `LOCATION:${escapeIcsText(course.room)}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'END:VEVENT'
    );
  });

  state.specials.forEach((sp) => {
    const [y, m, d] = sp.date.split('-').map(Number);
    const dateObj = new Date(y, m - 1, d);
    const dtStart = toIcsLocalDateTime(dateObj, sp.time || '14:00');
    const [hh, mm] = (sp.time || '14:00').split(':').map(Number);
    const endDateObj = new Date(y, m - 1, d, hh + 1, mm);
    const endTimeStr = `${String(endDateObj.getHours()).padStart(2, '0')}:${String(endDateObj.getMinutes()).padStart(2, '0')}`;
    const dtEnd = toIcsLocalDateTime(endDateObj, endTimeStr);

    const desc = [
      `Tipo: ${sp.type}`,
      sp.course ? `Grupo: ${sp.course}` : '',
      sp.notes || ''
    ]
      .filter(Boolean)
      .join('\\n');

    lines.push(
      'BEGIN:VEVENT',
      `UID:planificar-special-${sp.id}@programacion-uruguay`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=America/Montevideo:${dtStart}`,
      `DTEND;TZID=America/Montevideo:${dtEnd}`,
      `SUMMARY:${escapeIcsText('⭐ ' + sp.title)}`,
      `LOCATION:${escapeIcsText(sp.location || '')}`,
      `DESCRIPTION:${escapeIcsText(desc)}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');

  const blob = new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'agenda-planificar.ics';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('Archivo agenda-planificar.ics descargado');
}

/* Events */
document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      b.classList.toggle('active', b === btn);
      b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
    });
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const isMatch = panel.id === `tab-${activeTab}`;
      panel.classList.toggle('active', isMatch);
      panel.hidden = !isMatch;
    });
  });
});

document.getElementById('btn-new-course').addEventListener('click', () => openCourseModal());
document.getElementById('btn-new-special').addEventListener('click', () => {
  document.getElementById('form-special').reset();
  document.getElementById('special-date').value = new Date().toISOString().slice(0, 10);
  document.getElementById('modal-special').showModal();
});
document.getElementById('btn-new-special-inline').addEventListener('click', () => {
  document.getElementById('btn-new-special').click();
});
document.getElementById('btn-export-ics').addEventListener('click', exportIcs);

document.getElementById('btn-reset-demo').addEventListener('click', () => {
  state = structuredClone(DEFAULT_DATA);
  saveState();
  renderAll();
  showToast('Datos de ejemplo restaurados');
});

document.getElementById('btn-clear-all').addEventListener('click', () => {
  state = { courses: [], specials: [] };
  saveState();
  renderAll();
  showToast('Agenda vaciada');
});

document.getElementById('filter-pending-kits').addEventListener('change', renderKits);

document.getElementById('course-progress').addEventListener('input', (e) => {
  document.getElementById('course-progress-val').textContent = e.target.value;
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.closeModal).close();
  });
});

document.getElementById('form-course').addEventListener('submit', (e) => {
  e.preventDefault();
  const id = document.getElementById('course-id').value;
  const payload = {
    name: document.getElementById('course-name').value.trim(),
    day: document.getElementById('course-day').value,
    start: document.getElementById('course-start').value,
    end: document.getElementById('course-end').value,
    room: document.getElementById('course-room').value.trim(),
    project: document.getElementById('course-project').value.trim(),
    present: Number(document.getElementById('course-present').value) || 0,
    total: Math.max(1, Number(document.getElementById('course-total').value) || 1),
    progress: Number(document.getElementById('course-progress').value) || 0,
    status: document.getElementById('course-status').value
  };

  if (id) {
    const existing = state.courses.find((c) => c.id === id);
    if (existing) Object.assign(existing, payload);
    showToast('Curso actualizado');
  } else {
    state.courses.push({
      id: 'c_' + Date.now(),
      ...payload,
      kits: []
    });
    showToast('Curso agregado');
  }

  saveState();
  renderAll();
  document.getElementById('modal-course').close();
});

document.getElementById('form-special').addEventListener('submit', (e) => {
  e.preventDefault();
  state.specials.push({
    id: 's_' + Date.now(),
    title: document.getElementById('special-title').value.trim(),
    type: document.getElementById('special-type').value,
    course: document.getElementById('special-course').value.trim(),
    date: document.getElementById('special-date').value,
    time: document.getElementById('special-time').value,
    location: document.getElementById('special-location').value.trim(),
    notes: document.getElementById('special-notes').value.trim()
  });
  saveState();
  renderAll();
  document.getElementById('modal-special').close();
  showToast('Fecha especial agendada');
});

document.addEventListener('click', (e) => {
  const target = e.target.closest('button, input');
  if (!target) return;

  if (target.dataset.cycleStatus) cycleStatus(target.dataset.cycleStatus);
  else if (target.dataset.setStatus) setStatus(target.dataset.setStatus, target.dataset.statusVal);
  else if (target.dataset.attInc) adjustAttendance(target.dataset.attInc, 1);
  else if (target.dataset.attDec) adjustAttendance(target.dataset.attDec, -1);
  else if (target.dataset.progInc) adjustProgress(target.dataset.progInc, 5);
  else if (target.dataset.progDec) adjustProgress(target.dataset.progDec, -5);
  else if (target.dataset.editCourse) openCourseModal(target.dataset.editCourse);
  else if (target.dataset.deleteCourse) deleteCourse(target.dataset.deleteCourse);
  else if (target.dataset.removeKit) removeKitItem(target.dataset.removeKit, target.dataset.kitId);
  else if (target.dataset.deleteSpecial) deleteSpecial(target.dataset.deleteSpecial);
});

document.addEventListener('change', (e) => {
  const target = e.target;
  if (target.dataset && target.dataset.toggleKit) {
    toggleKit(target.dataset.toggleKit, target.dataset.kitId);
  }
});

document.addEventListener('submit', (e) => {
  const form = e.target;
  if (form.dataset && form.dataset.addKitForm) {
    e.preventDefault();
    const input = form.querySelector('input');
    addKitItem(form.dataset.addKitForm, input.value);
    input.value = '';
  }
});

renderAll();
