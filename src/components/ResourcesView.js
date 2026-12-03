/**
 * Componente: Banco de actividades, enlaces y recursos educativos.
 * @module components/ResourcesView
 */

import { escapeHtml } from '../utils/dom.js';

function safeHref(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function renderResourcesView(container, state, { category = '' } = {}) {
  const resources = (state.resources || []).filter((r) =>
    category ? r.category === category : true
  );

  if (resources.length === 0) {
    container.innerHTML =
      '<div class="empty-block">No hay recursos en esta categoría. Agrega enlaces, guías o actividades.</div>';
    return;
  }

  container.innerHTML = `
    <div class="kits-grid">
      ${resources
        .map((r) => {
          const href = safeHref(r.url);
          return `
          <article class="card">
            <header class="card-head">
              <div>
                <h3 class="card-title">${escapeHtml(r.title)}</h3>
                <span class="count-pill" style="margin-top:6px;">${escapeHtml(r.category)}</span>
              </div>
              <button type="button" class="icon-btn sm" data-delete-resource="${r.id}" aria-label="Eliminar ${escapeHtml(r.title)}">🗑️</button>
            </header>
            ${r.description ? `<p class="resource-desc">${escapeHtml(r.description)}</p>` : ''}
            ${
              href
                ? `<a class="resource-link" href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">Abrir recurso ↗</a>`
                : ''
            }
          </article>`;
        })
        .join('')}
    </div>
  `;
}
