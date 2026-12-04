/**
 * Store centralizado con patrón Pub/Sub, migraciones de esquema y respaldo JSON.
 * Diseñado para funcionar tanto en navegador (localStorage) como en tests Node.js.
 * @module state/store
 */

import {
  DEFAULT_STATE,
  PLAN_STATUSES,
  PROJECT_STATUSES,
  SCHEMA_VERSION,
  STORAGE_KEY
} from '../config/constants.js';

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function normalizeHistory(rawHistory) {
  if (!Array.isArray(rawHistory)) return [];
  return rawHistory
    .map((entry, idx) => ({
      id: String(entry?.id || `h_${Date.now()}_${idx}`),
      date: String(entry?.date || '').trim(),
      text: String(entry?.text || '').trim()
    }))
    .filter((entry) => entry.date || entry.text);
}

function normalizeTeacherNotes(rawNotes) {
  if (!Array.isArray(rawNotes)) return [];
  return rawNotes
    .map((entry, idx) => ({
      id: String(entry?.id || `tn_${Date.now()}_${idx}`),
      date: String(entry?.date || '').trim(),
      author: String(entry?.author || 'Docente').trim() || 'Docente',
      text: String(entry?.text || '').trim()
    }))
    .filter((entry) => entry.text);
}

/**
 * Migra datos guardados de versiones anteriores al esquema actual.
 * @param {unknown} raw
 * @returns {object}
 */
export function migrateState(raw) {
  if (!raw || typeof raw !== 'object') {
    return clone(DEFAULT_STATE);
  }

  const courses = Array.isArray(raw.courses)
    ? raw.courses.map((c) => ({
        id: String(c.id || `c_${Date.now()}`),
        name: String(c.name || 'Curso sin nombre'),
        subgroup: String(c.subgroup || ''),
        teacher: String(c.teacher || ''),
        substituteTeacher: String(c.substituteTeacher || ''),
        startDate: String(c.startDate || ''),
        endDate: String(c.endDate || ''),
        day: String(c.day || 'Lunes'),
        start: String(c.start || '08:30'),
        end: String(c.end || '10:00'),
        room: String(c.room || ''),
        project: String(c.project || ''),
        present: Number.isFinite(Number(c.present)) ? Math.max(0, Number(c.present)) : 0,
        total: Number.isFinite(Number(c.total)) ? Math.max(1, Number(c.total)) : 1,
        progress: Number.isFinite(Number(c.progress))
          ? Math.max(0, Math.min(100, Number(c.progress)))
          : 0,
        status: PROJECT_STATUSES.some((s) => s.id === c.status) ? c.status : 'armado',
        kits: Array.isArray(c.kits)
          ? c.kits.map((k) => ({
              id: String(k.id || `k_${Date.now()}`),
              name: String(k.name || ''),
              ready: Boolean(k.ready)
            }))
          : []
      }))
    : [];

  const specials = Array.isArray(raw.specials)
    ? raw.specials.map((s) => ({
        id: String(s.id || `s_${Date.now()}`),
        title: String(s.title || 'Evento'),
        type: String(s.type || 'Otro'),
        course: String(s.course || ''),
        date: String(s.date || ''),
        time: String(s.time || '14:00'),
        location: String(s.location || ''),
        notes: String(s.notes || ''),
        noClasses: Boolean(s.noClasses)
      }))
    : [];

  const plans = Array.isArray(raw.plans)
    ? raw.plans.map((p) => ({
        id: String(p.id || `p_${Date.now()}`),
        title: String(p.title || 'Planificación sin título'),
        course: String(p.course || ''),
        teacher: String(p.teacher || ''),
        day: String(p.day || ''),
        date: String(p.date || ''),
        objectives: String(p.objectives || ''),
        contents: String(p.contents || ''),
        activities: String(p.activities || ''),
        status: PLAN_STATUSES.some((s) => s.id === p.status) ? p.status : 'borrador',
        adminReview: ['pending', 'approved', 'changes_requested'].includes(p.adminReview)
          ? p.adminReview
          : 'pending',
        adminFeedback: String(p.adminFeedback || '')
      }))
    : [];

  const students = Array.isArray(raw.students)
    ? raw.students.map((st) => ({
        id: String(st.id || `st_${Date.now()}`),
        name: String(st.name || ''),
        birthDate: String(st.birthDate || ''),
        year: String(st.year || ''),
        course: String(st.course || ''),
        subgroup: String(st.subgroup || ''),
        grade: String(st.grade || ''),
        notes: String(st.notes || ''),
        photo: typeof st.photo === 'string' ? st.photo : '',
        history: normalizeHistory(st.history),
        teacherNotes: normalizeTeacherNotes(st.teacherNotes)
      }))
    : [];

  const resources = Array.isArray(raw.resources)
    ? raw.resources.map((r) => ({
        id: String(r.id || `r_${Date.now()}`),
        title: String(r.title || 'Recurso'),
        category: String(r.category || 'Otro'),
        url: String(r.url || ''),
        description: String(r.description || '')
      }))
    : [];

  const teachers = Array.isArray(raw.teachers)
    ? [...new Set(raw.teachers.map((t) => String(t || '').trim()).filter(Boolean))]
    : [];

  const users =
    Array.isArray(raw.users) && raw.users.length > 0
      ? raw.users
          .map((u, idx) => ({
            id: String(u.id || `u_${Date.now()}_${idx}`),
            username: String(u.username || '').trim().toLowerCase(),
            password: String(u.password || ''),
            name: String(u.name || u.username || '').trim(),
            role: u.role === 'admin' ? 'admin' : 'docente'
          }))
          .filter((u) => u.username)
      : clone(DEFAULT_STATE.users);

  return {
    schemaVersion: SCHEMA_VERSION,
    teachers,
    users,
    courses,
    specials,
    plans,
    students,
    resources
  };
}

export function createStore(storage = globalThis.localStorage) {
  let state = loadInitial();
  const listeners = new Set();

  function loadInitial() {
    try {
      if (storage) {
        const saved = storage.getItem(STORAGE_KEY) || storage.getItem('planificar_agenda_v1');
        if (saved) {
          return migrateState(JSON.parse(saved));
        }
      }
    } catch {
      // Si el almacenamiento está corrupto, cae a DEFAULT_STATE
    }
    return clone(DEFAULT_STATE);
  }

  function persist() {
    try {
      if (storage) {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignora errores de cuota en modo privado
    }
  }

  function emit() {
    const snapshot = clone(state);
    listeners.forEach((fn) => fn(snapshot));
  }

  function notify() {
    persist();
    emit();
  }

  return {
    getState() {
      return clone(state);
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    syncFromStorage() {
      try {
        if (!storage) return false;
        const saved = storage.getItem(STORAGE_KEY);
        if (!saved) return false;
        const next = migrateState(JSON.parse(saved));
        if (JSON.stringify(next) === JSON.stringify(state)) return false;
        state = next;
        emit();
        return true;
      } catch {
        return false;
      }
    },

    addCourse(payload) {
      const teacher = String(payload.teacher || '').trim();
      if (teacher) {
        if (!Array.isArray(state.teachers)) state.teachers = [];
        if (!state.teachers.includes(teacher)) state.teachers.push(teacher);
      }
      const course = {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: payload.name.trim(),
        subgroup: String(payload.subgroup || '').trim(),
        teacher,
        substituteTeacher: String(payload.substituteTeacher || '').trim(),
        startDate: String(payload.startDate || '').trim(),
        endDate: String(payload.endDate || '').trim(),
        day: payload.day,
        start: payload.start,
        end: payload.end,
        room: payload.room.trim(),
        project: (payload.project || '').trim(),
        present: Math.max(0, Number(payload.present) || 0),
        total: Math.max(1, Number(payload.total) || 1),
        progress: Math.max(0, Math.min(100, Number(payload.progress) || 0)),
        status: payload.status || 'armado',
        kits: Array.isArray(payload.kits) ? payload.kits : []
      };
      state.courses.push(course);
      notify();
      return course;
    },

    updateCourse(courseId, payload) {
      const target = state.courses.find((c) => c.id === courseId);
      if (!target) return null;
      const teacher = payload.teacher !== undefined ? String(payload.teacher).trim() : (target.teacher || '');
      if (teacher) {
        if (!Array.isArray(state.teachers)) state.teachers = [];
        if (!state.teachers.includes(teacher)) state.teachers.push(teacher);
      }
      Object.assign(target, {
        name: payload.name.trim(),
        subgroup: payload.subgroup !== undefined ? String(payload.subgroup).trim() : (target.subgroup || ''),
        teacher,
        substituteTeacher:
          payload.substituteTeacher !== undefined
            ? String(payload.substituteTeacher).trim()
            : (target.substituteTeacher || ''),
        startDate: payload.startDate !== undefined ? String(payload.startDate).trim() : (target.startDate || ''),
        endDate: payload.endDate !== undefined ? String(payload.endDate).trim() : (target.endDate || ''),
        day: payload.day,
        start: payload.start,
        end: payload.end,
        room: payload.room.trim(),
        project: (payload.project || '').trim(),
        present: Math.max(0, Math.min(Math.max(1, Number(payload.total) || 1), Number(payload.present) || 0)),
        total: Math.max(1, Number(payload.total) || 1),
        progress: Math.max(0, Math.min(100, Number(payload.progress) || 0)),
        status: payload.status || target.status
      });
      notify();
      return clone(target);
    },

    deleteCourse(courseId) {
      const prevLen = state.courses.length;
      state.courses = state.courses.filter((c) => c.id !== courseId);
      if (state.courses.length !== prevLen) notify();
    },

    adjustAttendance(courseId, delta) {
      const course = state.courses.find((c) => c.id === courseId);
      if (!course) return;
      course.present = Math.max(0, Math.min(course.total, course.present + delta));
      notify();
    },

    adjustProgress(courseId, delta) {
      const course = state.courses.find((c) => c.id === courseId);
      if (!course) return;
      course.progress = Math.max(0, Math.min(100, course.progress + delta));
      notify();
    },

    setProjectStatus(courseId, statusId) {
      const course = state.courses.find((c) => c.id === courseId);
      if (!course || !PROJECT_STATUSES.some((s) => s.id === statusId)) return;
      course.status = statusId;
      notify();
    },

    cycleProjectStatus(courseId) {
      const course = state.courses.find((c) => c.id === courseId);
      if (!course) return null;
      const idx = PROJECT_STATUSES.findIndex((s) => s.id === course.status);
      const next = PROJECT_STATUSES[(idx + 1) % PROJECT_STATUSES.length];
      course.status = next.id;
      notify();
      return next;
    },

    toggleKit(courseId, kitId) {
      const course = state.courses.find((c) => c.id === courseId);
      const kit = course?.kits.find((k) => k.id === kitId);
      if (!kit) return;
      kit.ready = !kit.ready;
      notify();
    },

    addKit(courseId, name) {
      const trimmed = name.trim();
      const course = state.courses.find((c) => c.id === courseId);
      if (!course || !trimmed) return;
      course.kits.push({
        id: `k_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: trimmed,
        ready: false
      });
      notify();
    },

    removeKit(courseId, kitId) {
      const course = state.courses.find((c) => c.id === courseId);
      if (!course) return;
      course.kits = course.kits.filter((k) => k.id !== kitId);
      notify();
    },

    addSpecial(payload) {
      const item = {
        id: `s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: payload.title.trim(),
        type: payload.type || 'Otro',
        course: (payload.course || '').trim(),
        date: payload.date,
        time: payload.time || '14:00',
        location: (payload.location || '').trim(),
        notes: (payload.notes || '').trim(),
        noClasses: Boolean(payload.noClasses)
      };
      state.specials.push(item);
      notify();
      return item;
    },

    deleteSpecial(specialId) {
      state.specials = state.specials.filter((s) => s.id !== specialId);
      notify();
    },

    addPlan(payload) {
      const teacher = (payload.teacher || '').trim();
      if (teacher) {
        if (!Array.isArray(state.teachers)) state.teachers = [];
        if (!state.teachers.includes(teacher)) state.teachers.push(teacher);
      }
      const item = {
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: payload.title.trim(),
        course: (payload.course || '').trim(),
        teacher,
        day: (payload.day || '').trim(),
        date: (payload.date || '').trim(),
        objectives: (payload.objectives || '').trim(),
        contents: (payload.contents || '').trim(),
        activities: (payload.activities || '').trim(),
        status: PLAN_STATUSES.some((s) => s.id === payload.status) ? payload.status : 'borrador',
        adminReview: 'pending',
        adminFeedback: ''
      };
      state.plans.push(item);
      notify();
      return item;
    },

    reviewPlan(planId, { adminReview, adminFeedback }) {
      const plan = state.plans.find((p) => p.id === planId);
      if (!plan) return null;
      if (['pending', 'approved', 'changes_requested'].includes(adminReview)) {
        plan.adminReview = adminReview;
      }
      if (adminFeedback !== undefined) {
        plan.adminFeedback = String(adminFeedback).trim();
      }
      notify();
      return clone(plan);
    },

    addTeacher(name) {
      const clean = String(name || '').trim();
      if (!clean) return null;
      if (!Array.isArray(state.teachers)) state.teachers = [];
      if (!state.teachers.includes(clean)) {
        state.teachers.push(clean);
        notify();
      }
      return clean;
    },

    authenticateUser(username, password) {
      const uname = String(username || '').trim().toLowerCase();
      const pass = String(password || '');
      if (!uname || !pass) return null;
      const found = (state.users || []).find(
        (u) => u.username.toLowerCase() === uname && u.password === pass
      );
      if (!found) return null;
      return {
        id: found.id,
        username: found.username,
        name: found.name,
        role: found.role
      };
    },

    addUser(payload) {
      const username = String(payload?.username || '').trim().toLowerCase();
      const password = String(payload?.password || '');
      const name = String(payload?.name || username).trim();
      const role = payload?.role === 'admin' ? 'admin' : 'docente';
      if (!username || !password || !name) return null;
      if (!Array.isArray(state.users)) state.users = [];
      if (state.users.some((u) => u.username.toLowerCase() === username)) return null;
      const item = {
        id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        username,
        password,
        name,
        role
      };
      state.users.push(item);
      if (role === 'docente') {
        if (!Array.isArray(state.teachers)) state.teachers = [];
        if (!state.teachers.includes(name)) state.teachers.push(name);
      }
      notify();
      return clone(item);
    },

    deleteUser(userId) {
      const target = (state.users || []).find((u) => u.id === userId);
      if (!target) return false;
      if (target.role === 'admin') {
        const adminCount = (state.users || []).filter((u) => u.role === 'admin').length;
        if (adminCount <= 1) return false;
      }
      state.users = state.users.filter((u) => u.id !== userId);
      notify();
      return true;
    },

    cyclePlanStatus(planId) {
      const plan = state.plans.find((p) => p.id === planId);
      if (!plan) return null;
      const idx = PLAN_STATUSES.findIndex((s) => s.id === plan.status);
      const next = PLAN_STATUSES[(idx + 1) % PLAN_STATUSES.length];
      plan.status = next.id;
      notify();
      return next;
    },

    deletePlan(planId) {
      state.plans = state.plans.filter((p) => p.id !== planId);
      notify();
    },

    addStudent(payload) {
      const name = (payload.name || '').trim();
      if (!name) return null;
      const item = {
        id: `st_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name,
        birthDate: String(payload.birthDate || '').trim(),
        year: String(payload.year || '').trim(),
        course: (payload.course || '').trim(),
        subgroup: String(payload.subgroup || '').trim(),
        grade: (payload.grade || '').trim(),
        notes: (payload.notes || '').trim(),
        photo: typeof payload.photo === 'string' ? payload.photo : '',
        history: normalizeHistory(payload.history),
        teacherNotes: normalizeTeacherNotes(payload.teacherNotes)
      };
      state.students.push(item);
      notify();
      return item;
    },

    updateStudent(studentId, patch) {
      const st = state.students.find((item) => item.id === studentId);
      if (!st) return null;
      if (patch.name !== undefined) {
        const nextName = String(patch.name).trim();
        if (nextName) st.name = nextName;
      }
      if (patch.birthDate !== undefined) st.birthDate = String(patch.birthDate).trim();
      if (patch.year !== undefined) st.year = String(patch.year).trim();
      if (patch.course !== undefined) st.course = String(patch.course).trim();
      if (patch.subgroup !== undefined) st.subgroup = String(patch.subgroup).trim();
      if (patch.grade !== undefined) st.grade = String(patch.grade).trim();
      if (patch.notes !== undefined) st.notes = String(patch.notes).trim();
      if (patch.photo !== undefined) st.photo = typeof patch.photo === 'string' ? patch.photo : '';
      if (patch.history !== undefined) st.history = normalizeHistory(patch.history);
      if (patch.teacherNotes !== undefined) st.teacherNotes = normalizeTeacherNotes(patch.teacherNotes);
      notify();
      return clone(st);
    },

    addTeacherNote(studentId, payload) {
      const st = state.students.find((item) => item.id === studentId);
      const text = String(payload?.text || '').trim();
      if (!st || !text) return null;
      if (!Array.isArray(st.teacherNotes)) st.teacherNotes = [];
      const note = {
        id: `tn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        date: String(payload?.date || new Date().toLocaleDateString('es-UY')).trim(),
        author: String(payload?.author || 'Docente').trim() || 'Docente',
        text
      };
      st.teacherNotes.push(note);
      notify();
      return clone(note);
    },

    deleteTeacherNote(studentId, noteId) {
      const st = state.students.find((item) => item.id === studentId);
      if (!st || !Array.isArray(st.teacherNotes)) return;
      st.teacherNotes = st.teacherNotes.filter((n) => n.id !== noteId);
      notify();
    },

    deleteStudent(studentId) {
      state.students = state.students.filter((st) => st.id !== studentId);
      notify();
    },

    splitGroupIntoTeams(groupName, team1 = 'Equipo 1', team2 = 'Equipo 2') {
      const targetGroup = String(groupName || '').trim();
      const t1 = String(team1 || 'Equipo 1').trim() || 'Equipo 1';
      const t2 = String(team2 || 'Equipo 2').trim() || 'Equipo 2';
      const members = state.students.filter((st) => st.course === targetGroup);
      if (members.length === 0) return;
      const half = Math.ceil(members.length / 2);
      members.forEach((st, idx) => {
        st.subgroup = idx < half ? t1 : t2;
      });
      notify();
    },

    clearGroupSubgroups(groupName) {
      const targetGroup = String(groupName || '').trim();
      let changed = false;
      state.students.forEach((st) => {
        if (st.course === targetGroup && st.subgroup) {
          st.subgroup = '';
          changed = true;
        }
      });
      if (changed) notify();
    },

    addResource(payload) {
      const title = (payload.title || '').trim();
      if (!title) return null;
      const item = {
        id: `r_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        category: payload.category || 'Otro',
        url: (payload.url || '').trim(),
        description: (payload.description || '').trim()
      };
      state.resources.push(item);
      notify();
      return item;
    },

    deleteResource(resourceId) {
      state.resources = state.resources.filter((r) => r.id !== resourceId);
      notify();
    },

    resetDemo() {
      state = clone(DEFAULT_STATE);
      notify();
    },

    clearAll() {
      state = {
        schemaVersion: SCHEMA_VERSION,
        teachers: [],
        users: clone(DEFAULT_STATE.users),
        courses: [],
        specials: [],
        plans: [],
        students: [],
        resources: []
      };
      notify();
    },

    exportJson() {
      return JSON.stringify(state, null, 2);
    },

    importJson(jsonText) {
      const parsed = JSON.parse(jsonText);
      state = migrateState(parsed);
      notify();
      return clone(state);
    }
  };
}
