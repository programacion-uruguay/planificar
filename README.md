# Planificar · Agenda Docente

Agenda web para planificar cursos semanales de robótica y programación (Lunes a Viernes), con seguimiento de asistencia, avance, estado de proyectos, checklist de kits/materiales, fechas especiales y exportación a Google Calendar (`.ics`).

## Funcionalidades
- **Horario Semanal y Clases (🗓️):** Organización de lunes a viernes con aula/laboratorio, control rápido de asistencia (`presentes / total`), barra de avance y resumen de kits.
- **Estado de Proyectos y Entregas (🚀):** Cambio en un clic entre `🔧 En armado`, `💻 En programación`, `✅ Terminado (falta entregar)` y `🏆 Entregado / Evaluado`.
- **Checklist de Kits y Materiales (🧰):** Lista por curso para componentes de Arduino, Micro:bit, LEGO, sensores e impresión 3D.
- **Fechas Especiales (⭐):** Registro de muestras anuales, entregas finales y evaluaciones.
- **Exportación a Google Calendar (📆):** Descarga de `agenda-planificar.ics` con clases semanales recurrentes (`RRULE:FREQ=WEEKLY`) y fechas especiales en zona horaria `America/Montevideo`.

## Uso local
Abrir `index.html` directamente en el navegador o servir el directorio con cualquier servidor estático:
```bash
python3 -m http.server 8080
```
