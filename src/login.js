/**
 * Punto de entrada de la pantalla de inicio de sesión (index.html).
 * Detecta el tipo de usuario registrado (admin o docente) y redirige a su vista.
 * @module login
 */

import { SESSION_STORAGE_KEY, THEME_STORAGE_KEY } from './config/constants.js';
import { createStore } from './state/store.js';

const store = createStore();
const form = document.getElementById('form-login');
const errorBox = document.getElementById('login-error');
const themeBtn = document.getElementById('btn-login-theme');

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  if (themeBtn) themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* modo privado */
  }
}

function initTheme() {
  let saved = null;
  try {
    saved = localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    saved = null;
  }
  const prefersDark = globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}

function redirectByRole(role) {
  window.location.replace(role === 'admin' ? 'admin.html' : 'docente.html');
}

function checkExistingSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const session = JSON.parse(raw);
    const exists = (store.getState().users || []).some(
      (u) => u.id === session?.id && u.role === session?.role
    );
    if (exists) {
      redirectByRole(session.role);
    } else {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    }
  } catch {
    /* sesión inválida */
  }
}

themeBtn?.addEventListener('click', () => {
  applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
});

form?.addEventListener('submit', (e) => {
  e.preventDefault();
  errorBox.hidden = true;

  const username = document.getElementById('login-username').value;
  const password = document.getElementById('login-password').value;
  const user = store.authenticateUser(username, password);

  if (!user) {
    errorBox.textContent = 'Usuario o contraseña incorrectos.';
    errorBox.hidden = false;
    return;
  }

  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
  } catch {
    /* modo privado */
  }
  redirectByRole(user.role);
});

initTheme();
checkExistingSession();
