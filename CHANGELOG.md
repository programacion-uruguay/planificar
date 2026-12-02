# Changelog

## [1.1.0] - 2026-12-02
### Mejorado
- Refactorización completa a arquitectura modular con ES Modules (`src/config`, `src/state`, `src/services`, `src/components`, `src/utils`).
- Sistema de diseño CSS separado en tokens (`styles/tokens.css`), base (`styles/base.css`) y componentes (`styles/components.css`).
- Soporte para modo claro y modo oscuro (`[data-theme="dark"]`) persistido en `localStorage`.
- Versionado de esquema (`SCHEMA_VERSION`) con migración automática (`migrateState`) para actualizaciones seguras sin pérdida de datos.
- Exportación e importación de respaldos en JSON.
- Suite de pruebas unitarias con `node --test` y pipeline CI en GitHub Actions.

## [1.0.0] - 2026-12-02
### Agregado
- Versión inicial de la agenda docente con horario L–V, estado de proyectos, checklist de kits, fechas especiales y exportación `.ics`.
