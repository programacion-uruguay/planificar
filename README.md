# Planificar · Agenda Docente

Aplicación web modular para planificar cursos semanales de robótica y programación (Lunes a Viernes), diseñada con arquitectura desacoplada, sistema de diseño basado en tokens CSS y cero dependencias de build en producción.

## Arquitectura del Proyecto

```text
planificar/
├── index.html                  # Documento principal accesible (ES Modules)
├── package.json                # Scripts de desarrollo y pruebas (Node 22)
├── CHANGELOG.md                # Historial de versiones
├── .github/workflows/ci.yml    # Verificación automática en cada push/PR
├── styles/
│   ├── main.css                # Punto de entrada CSS
│   ├── tokens.css              # Design tokens (colores, tipografía, tema claro/oscuro)
│   ├── base.css                # Reset, accesibilidad y layout base
│   └── components.css          # Estilos de tarjetas, grillas, modales y controles
├── src/
│   ├── main.js                 # Inicialización, tema, modales y delegación de eventos
│   ├── config/constants.js     # Configuración global, zona horaria y datos semilla
│   ├── state/store.js          # Store reactivo (Pub/Sub), migraciones y respaldo JSON
│   ├── services/icsExporter.js # Generador puro RFC 5545 para Google Calendar (.ics)
│   ├── utils/dom.js            # Sanitización XSS, formateo de fechas y notificaciones
│   └── components/             # Renderizadores desacoplados por sección
│       ├── SummaryBar.js
│       ├── WeekSchedule.js
│       ├── ProjectsBoard.js
│       ├── KitsChecklist.js
│       └── SpecialsList.js
└── tests/
    ├── store.test.js           # Pruebas de Store, migraciones y respaldos
    └── icsExporter.test.js     # Pruebas de generación .ics
```

## Funcionalidades
- **Horario Semanal (🗓️):** Organización Lunes–Viernes, aula/laboratorio, control rápido de asistencia (`presentes / total`), barra de avance y resumen de kits.
- **Proyectos y Entregas (🚀):** Cambio en un clic entre `🔧 En armado`, `💻 En programación`, `✅ Terminado (falta entregar)` y `🏆 Entregado / Evaluado`.
- **Checklist de Kits (🧰):** Lista de componentes por curso (Arduino, Micro:bit, LEGO, sensores, impresión 3D) con filtro de pendientes.
- **Fechas Especiales (⭐):** Muestras anuales, entregas finales y evaluaciones.
- **Exportación a Google Calendar (📆):** Descarga de `agenda-planificar.ics` en zona horaria `America/Montevideo`.
- **Respaldo y Actualización Segura (💾):** Exportar/importar JSON + versionado automático de esquema (`migrateState`) para no perder datos entre versiones.
- **Modo Claro / Oscuro (🌙 / ☀️):** Adaptable automáticamente y con selector manual.

## Desarrollo y Pruebas

1. **Levantar servidor local** (requerido para ES Modules):
   ```bash
   npm run dev
   ```
   Luego abrir `http://localhost:8080`.

2. **Ejecutar pruebas unitarias y chequeo de sintaxis**:
   ```bash
   npm run check
   ```

## Cómo extender la aplicación
- **Agregar una nueva sección o pestaña:** crear un componente en `src/components/`, añadir el botón de pestaña en `index.html` y suscribir su renderizado en `src/main.js`.
- **Cambiar el esquema de datos:** incrementar `SCHEMA_VERSION` en `src/config/constants.js` y actualizar `migrateState` en `src/state/store.js` para migrar los datos existentes en `localStorage`.
