# Planificar · Agenda Docente

Agenda web modular estilo calendario para docentes de robótica y programación (Lunes a Viernes), pensada para computadora y celular por igual, con cero dependencias de build en producción.

## Arquitectura del Proyecto

```text
planificar/
├── index.html                   # Documento principal accesible (ES Modules)
├── package.json                 # Scripts de desarrollo y pruebas (Node 22)
├── CHANGELOG.md                 # Historial de versiones
├── .github/workflows/ci.yml     # Verificación automática en cada push/PR
├── styles/
│   ├── main.css                 # Punto de entrada CSS
│   ├── tokens.css               # Design tokens (paleta neutra cálida + 8 tonos de grupo)
│   ├── base.css                 # Reset, tipografía y accesibilidad
│   ├── layout.css               # Topbar, resumen, pestañas y reglas responsive
│   ├── calendar.css             # Grilla horaria semanal y vista diaria móvil
│   └── components.css           # Drawer, modales, kanban, checklist, línea de tiempo y toast
├── src/
│   ├── main.js                  # Controlador de vistas, navegación semanal, tema y eventos
│   ├── config/constants.js      # Configuración global, zona horaria y datos semilla
│   ├── state/store.js           # Store reactivo (Pub/Sub), migraciones y respaldo JSON
│   ├── services/icsExporter.js  # Generador puro RFC 5545 para Google Calendar (.ics)
│   ├── utils/
│   │   ├── dom.js               # Sanitización XSS y notificaciones
│   │   ├── time.js              # Semanas, rangos horarios y carriles de superposición
│   │   └── color.js             # Paleta estable de colores por grupo
│   └── components/
│       ├── SummaryBar.js        # Próxima clase y métricas clave
│       ├── CalendarGrid.js      # Grilla semanal por horas (Lun–Vie)
│       ├── CourseDrawer.js      # Panel lateral con asistencia, avance, estado y materiales
│       ├── ProjectsBoard.js     # Tablero kanban por estado de proyecto
│       ├── KitsChecklist.js     # Checklist de materiales ordenado por día y hora
│       └── SpecialsList.js      # Línea de tiempo de fechas especiales con cuenta regresiva
└── tests/
    ├── store.test.js            # Pruebas de Store, migraciones y respaldos
    ├── icsExporter.test.js      # Pruebas de generación .ics
    └── time.test.js             # Pruebas de tiempo, superposiciones y colores
```

## Desarrollo y Pruebas

1. **Levantar servidor local** (requerido para ES Modules):
   ```bash
   npm run dev
   ```
   Luego abrir `http://localhost:8080`.

2. **Ejecutar verificación completa** (sintaxis de todos los módulos + 12 pruebas unitarias):
   ```bash
   npm run check
   ```
