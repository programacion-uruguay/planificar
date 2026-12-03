/**
 * Configuración centralizada y datos iniciales de Planificar.
 * @module config/constants
 */

export const SCHEMA_VERSION = 1;
export const STORAGE_KEY = 'planificar_agenda_state';
export const THEME_STORAGE_KEY = 'planificar_theme';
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
  ]
};

export function getStatusMeta(statusId) {
  return PROJECT_STATUSES.find((s) => s.id === statusId) || PROJECT_STATUSES[0];
}
