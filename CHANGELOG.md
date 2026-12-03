# Changelog

## [2.0.0] - 2026-12-02
### Rediseño visual completo
- **Grilla semanal por horas** (`CalendarGrid`): estilo calendario real con bloques de color distintos por grupo (`tone-0` a `tone-7`), carriles automáticos para clases superpuestas, línea de hora actual y fila superior para fechas especiales de la semana.
- **Vista móvil de día único:** selector de 5 días con puntos de color y navegación rápida entre semanas (`Hoy`, anterior, siguiente).
- **Panel lateral de detalle (`CourseDrawer`):** al tocar cualquier clase se abre un drawer con asistencia, avance, estado del proyecto y checklist de materiales en un solo lugar.
- **Tablero Kanban de proyectos (`ProjectsBoard`):** 4 columnas por estado con flechas rápidas para mover proyectos.
- **Línea de tiempo de fechas especiales (`SpecialsList`):** orden cronológico con cuenta regresiva (`Hoy`, `Mañana`, `En X días`).
- **Resumen compacto (`SummaryBar`):** destaca la próxima clase con acceso directo al detalle.
- **Sistema de diseño v2:** paleta neutra cálida en modo claro y oscuro, nueva capa `styles/layout.css` y `styles/calendar.css`.
- **Pruebas ampliadas:** 12 tests unitarios (`tests/time.test.js`, `tests/store.test.js`, `tests/icsExporter.test.js`).

## [1.1.0] - 2026-12-02
### Mejorado
- Refactorización a arquitectura modular con ES Modules (`src/config`, `src/state`, `src/services`, `src/components`, `src/utils`).
- Sistema de diseño CSS basado en tokens, modo claro/oscuro, migraciones de esquema (`SCHEMA_VERSION`), respaldo JSON y CI en GitHub Actions.

## [1.0.0] - 2026-12-02
### Agregado
- Versión inicial de la agenda docente con horario L–V, estado de proyectos, checklist de kits, fechas especiales y exportación `.ics`.
