/**
 * Configuración centralizada y datos iniciales de Planificar.
 * @module config/constants
 */

export const SCHEMA_VERSION = 2;
export const STORAGE_KEY = 'planificar_agenda_state';
export const THEME_STORAGE_KEY = 'planificar_theme';
export const SIDEBAR_STORAGE_KEY = 'planificar_sidebar_collapsed';
export const APP_MODE_STORAGE_KEY = 'planificar_app_mode';
export const ACTIVE_TEACHER_STORAGE_KEY = 'planificar_active_teacher';
export const SESSION_STORAGE_KEY = 'planificar_session';
export const TIMEZONE = 'America/Montevideo';

export const DAYS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];

export const DAY_TO_RRULE = Object.freeze({
  Lunes: 'MO',
  Martes: 'TU',
  Miércoles: 'WE',
  Jueves: 'TH',
  Viernes: 'FR'
});

export const DAY_TO_JS_INDEX = Object.freeze({
  Lunes: 1,
  Martes: 2,
  Miércoles: 3,
  Jueves: 4,
  Viernes: 5
});

export const DAY_SHORT = Object.freeze({
  Lunes: 'Lun',
  Martes: 'Mar',
  Miércoles: 'Mié',
  Jueves: 'Jue',
  Viernes: 'Vie'
});

/** Rango horario mínimo visible en la grilla (se expande según las clases cargadas). */
export const CALENDAR = Object.freeze({
  minStartHour: 8,
  minEndHour: 17,
  tones: 8
});

export const PROJECT_STATUSES = Object.freeze([
  { id: 'armado', label: '🔧 En armado', short: 'En armado', emoji: '🔧', badgeClass: 'badge-armado' },
  { id: 'programacion', label: '💻 En programación', short: 'Programación', emoji: '💻', badgeClass: 'badge-programacion' },
  { id: 'terminado', label: '✅ Terminado (falta entregar)', short: 'Terminado', emoji: '✅', badgeClass: 'badge-terminado' },
  { id: 'entregado', label: '🏆 Entregado / Evaluado', short: 'Entregado', emoji: '🏆', badgeClass: 'badge-entregado' }
]);

export const PLAN_STATUSES = Object.freeze([
  { id: 'borrador', label: 'Borrador', emoji: '📝' },
  { id: 'en_curso', label: 'En curso', emoji: '▶️' },
  { id: 'dictada', label: 'Dictada', emoji: '✅' }
]);

export const RESOURCE_CATEGORIES = Object.freeze([
  'Micro:bit',
  'Arduino',
  'LEGO',
  'Scratch / Python',
  'Guía docente',
  'Otro'
]);

export const DEFAULT_STATE = {
  schemaVersion: SCHEMA_VERSION,
  courses: [
    {
      id: 'c_lun_1',
      name: '5 años B',
      day: 'Lunes',
      start: '12:00',
      end: '13:00',
      room: 'Por definir',
      project: 'Por definir',
      present: 0,
      total: 20,
      progress: 0,
      status: 'armado',
      kits: []
    },
    {
      id: 'c_lun_2',
      name: '2do A',
      day: 'Lunes',
      start: '13:00',
      end: '15:00',
      room: 'Por definir',
      project: 'Por definir',
      present: 0,
      total: 22,
      progress: 0,
      status: 'armado',
      kits: []
    },
    {
      id: 'c_lun_3',
      name: '2do B',
      day: 'Lunes',
      start: '15:00',
      end: '16:30',
      room: 'Por definir',
      project: 'Por definir',
      present: 0,
      total: 22,
      progress: 0,
      status: 'armado',
      kits: []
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
  ],
  teachers: ['Prof. Laura', 'Prof. Martín'],
  users: [
    { id: 'u_admin', username: 'admin', password: '123', name: 'Administrativo', role: 'admin' },
    { id: 'u_laura', username: 'laura', password: '123', name: 'Prof. Laura', role: 'docente' },
    { id: 'u_martin', username: 'martin', password: '123', name: 'Prof. Martín', role: 'docente' }
  ],
  plans: [
    {
      id: 'p1',
      title: 'Unidad 1: Sensores y variables ambientales',
      course: 'Micro:bit 5to',
      teacher: 'Prof. Laura',
      day: 'Martes',
      date: '',
      objectives: 'Leer temperatura y humedad con bloques condicionales y mostrar alertas en la matriz LED.',
      contents: 'Entradas analógicas, variables, estructuras if/else, calibración básica.',
      activities: '1. Conectar DHT11. 2. Programar lectura cada 5s. 3. Probar umbral de calor con secador.',
      status: 'en_curso'
    },
    {
      id: 'p2',
      title: 'Introducción a servomotores y ángulos',
      course: 'Arduino & Sensores 6to',
      teacher: 'Prof. Martín',
      day: 'Jueves',
      date: '',
      objectives: 'Controlar la posición de dos servomotores SG90 usando potenciómetros.',
      contents: 'Librería Servo.h, mapeo de valores analogRead (0–1023 a 0–180°).',
      activities: 'Armado en protoboard y rutina de movimiento suave para pinza robótica.',
      status: 'borrador'
    }
  ],
  students: [
    { id: 'st1', name: 'Lucía Fernández', course: 'Micro:bit 5to', grade: 'MB', notes: 'Excelente liderazgo en el armado.' },
    { id: 'st2', name: 'Mateo Rodríguez', course: 'Micro:bit 5to', grade: 'B', notes: 'Terminó la programación del sensor.' },
    { id: 'st3', name: 'Sofía Pereira', course: 'Arduino & Sensores 6to', grade: 'MB', notes: 'Ayudó a depurar el código de servos.' },
    { id: 'st4', name: 'Joaquín Silva', course: '2do A', grade: '', notes: 'Participa activamente en actividades en equipo.' }
  ],
  resources: [
    {
      id: 'r1',
      title: 'MakeCode para Micro:bit',
      category: 'Micro:bit',
      url: 'https://makecode.microbit.org/',
      description: 'Editor oficial por bloques y JavaScript/Python con simulador en vivo.'
    },
    {
      id: 'r2',
      title: 'Tinkercad Circuits (Arduino)',
      category: 'Arduino',
      url: 'https://www.tinkercad.com/circuits',
      description: 'Simulador online de placas Arduino, protoboards y sensores.'
    },
    {
      id: 'r3',
      title: 'Scratch — Comunidad Educativa',
      category: 'Scratch / Python',
      url: 'https://scratch.mit.edu/',
      description: 'Entorno de programación por bloques para videojuegos e historias interactivas.'
    }
  ]
};

export function getStatusMeta(statusId) {
  return PROJECT_STATUSES.find((s) => s.id === statusId) || PROJECT_STATUSES[0];
}

export function getPlanStatusMeta(statusId) {
  return PLAN_STATUSES.find((s) => s.id === statusId) || PLAN_STATUSES[0];
}
