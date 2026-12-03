/**
 * Componente: Checklist de materiales agrupado por día y clase.
 * @module components/KitsChecklist
 */

import { DAYS } from '../config/constants.js';
import { escapeHtml } from '../utils/dom.js';
import { toneForName } from '../utils/color.js';
import { toMinutes } from '../utils/time.js';

export function renderKitsChecklist(container, state, { onlyPending = false } = {}) {
  if (state.courses.length === 0) {
    container.innerHTML = '<div class="empty-block">Agrega una clase para armar su lista de materiales.</div>';
    return;
  }

  const sorted = [...state.courses].sort(
    (a, b) => DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || toMinutes(a.start) - toMinutes(b.start)
  );

  container.innerHTML = `
    <div class="kits-grid">
      ${sorted
        .map((c) => {
          const all = c.kits || [];
          const ready = all.filter((k) => k.ready).length;
          const visible = onlyPending ? all.filter((k) => !k.ready) : all;
          return `
          <article class="card">
            <header class="card-head">
              <div>
                <h3 class="card-title"><span class="tone-dot tone-${toneForName(c.name)}"></span>${escapeHtml(c.name)}</h3>
                <p class="card-sub">${escapeHtml(c.day)} · ${c.start}–${c.end}</p>
              </div>
              <span class="count-pill ${all.length && ready === all.length ? 'is-ok' : ''}">${ready}/${all.length}</span>
            </header>
            <ul class="check-list">
              ${
                visible.length
                  ? visible
                      .map(
                        (k) => `
                <li class="check-item ${k.ready ? 'is-done' : ''}">
                  <label>
                    <input type="checkbox" ${k.ready ? 'checked' : ''} data-toggle-kit="${c.id}" data-kit-id="${k.id}" />
                    <span>${escapeHtml(k.name)}</span>
                  </label>
                  <button type="button" class="icon-btn sm" data-remove-kit="${c.id}" data-kit-id="${k.id}" aria-label="Quitar ${escapeHtml(k.name)}">✕</button>
                </li>`
                      )
                      .join('')
                  : `<li class="empty-line">${onlyPending && all.length ? 'Todo listo ✅' : 'Sin materiales cargados.'}</li>`
              }
            </ul>
            <form class="inline-form" data-add-kit-form="${c.id}">
              <input type="text" required placeholder="Agregar material" aria-label="Nuevo material para ${escapeHtml(c.name)}" />
              <button type="submit" class="btn btn-secondary">+</button>
            </form>
          </article>`;
        })
        .join('')}
    </div>
  `;
}
