/**
 * Componente: Barra de métricas semanales.
 * @module components/SummaryBar
 */

export function renderSummaryBar(state) {
  const totalCourses = state.courses.length;
  const avgAttendance = totalCourses
    ? Math.round(
        state.courses.reduce(
          (acc, c) => acc + (c.total > 0 ? (c.present / c.total) * 100 : 0),
          0
        ) / totalCourses
      )
    : 0;

  const allKits = state.courses.flatMap((c) => c.kits || []);
  const readyKits = allKits.filter((k) => k.ready).length;

  document.getElementById('stat-courses').textContent = String(totalCourses);
  document.getElementById('stat-attendance').textContent = `${avgAttendance}%`;
  document.getElementById('stat-kits').textContent = `${readyKits} / ${allKits.length}`;
  document.getElementById('stat-specials').textContent = String(state.specials.length);
}
