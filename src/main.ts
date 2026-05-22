import './style.css';
import { userService } from './api/UserService';
import { renderProjectList, setupProjectEvents } from './views/projectsView';
import { renderStorySection, setupStoryEvents } from './views/storiesView';
import { renderTaskSection, setupTaskEvents } from './views/tasksView';
import { setupNotificationsPanel, renderNotificationBadge, showNotificationToast } from './views/notificationsView';
import { onNotificationCreated } from './api/notificationService';

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header id="app-header">
    <h1>ManageMe</h1>
    <div class="header-actions">
      <button id="notif-bell" class="notif-bell-btn" title="Powiadomienia">
        🔔<span id="notif-badge" class="notif-badge" hidden>0</span>
      </button>
      <button id="theme-toggle" class="theme-toggle-btn" title="Przełącz motyw">🌙</button>
      <div id="user-info"></div>
    </div>
  </header>

  <nav id="app-nav">
    <a href="#project-section" class="nav-link">Projekty</a>
    <a href="#story-section"   class="nav-link">Historyjki</a>
    <a href="#task-section"    class="nav-link">Zadania</a>
    <button id="nav-notif-btn" class="nav-link nav-notif-link">
      Powiadomienia
      <span id="nav-notif-badge" class="nav-notif-badge" hidden>0</span>
    </button>
  </nav>

  <div id="notif-backdrop" class="notif-backdrop" hidden></div>

  <div id="notif-panel" class="notif-panel" hidden>
    <div class="notif-panel-header">
      <h3>Powiadomienia</h3>
      <div class="flex items-center gap-2">
        <button id="notif-mark-all-btn" class="notif-mark-all-btn">Oznacz wszystkie</button>
        <button id="notif-panel-close-btn" class="modal-close-btn">×</button>
      </div>
    </div>
    <div id="notif-list-container" class="notif-list-container"></div>
  </div>

  <main>
    <section class="card" id="project-section">
      <div class="section-split">
        <div class="form-col">
          <h3 id="pf-title">Nowy projekt</h3>
          <form id="project-form">
            <input type="hidden" id="pf-id" />
            <div class="field">
              <label>Nazwa projektu</label>
              <input type="text" id="pf-name" required placeholder="np. System CRM" />
            </div>
            <div class="field">
              <label>Opis</label>
              <textarea id="pf-desc" placeholder="Krótki opis projektu..."></textarea>
            </div>
            <div class="btn-row">
              <button type="submit" id="pf-submit">Dodaj projekt</button>
              <button type="button" id="pf-cancel" hidden>Anuluj</button>
            </div>
          </form>
        </div>
        <div class="list-col">
          <h2>Lista projektów</h2>
          <ul id="project-list"></ul>
        </div>
      </div>
    </section>

    <section class="card" id="story-section" hidden>
      <div id="story-active-banner"></div>
      <div class="section-toolbar">
        <h2>Historyjki</h2>
        <button id="sf-toggle-btn" class="btn-add-toggle">＋ Dodaj historyjkę</button>
      </div>
      <div id="sf-form-wrap" class="form-panel" hidden>
        <h3 id="sf-title">Nowa historyjka</h3>
        <form id="story-form">
          <input type="hidden" id="sf-id" />
          <div class="field">
            <label>Nazwa historyjki</label>
            <input type="text" id="sf-name" required placeholder="np. Logowanie użytkownika" />
          </div>
          <div class="field">
            <label>Opis</label>
            <textarea id="sf-desc" placeholder="Opis historyjki..."></textarea>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Priorytet</label>
              <select id="sf-priority">
                <option value="low">Niski</option>
                <option value="medium" selected>Średni</option>
                <option value="high">Wysoki</option>
              </select>
            </div>
            <div class="field">
              <label>Właściciel</label>
              <select id="sf-owner"></select>
            </div>
          </div>
          <div class="field" id="sf-status-wrap" hidden>
            <label>Stan</label>
            <select id="sf-status">
              <option value="todo">Do zrobienia</option>
              <option value="doing">W trakcie</option>
              <option value="done">Zamknięte</option>
            </select>
          </div>
          <div class="btn-row">
            <button type="submit" id="sf-submit">Dodaj historyjkę</button>
            <button type="button" id="sf-cancel">Anuluj</button>
          </div>
        </form>
      </div>
      <div id="story-board" class="kanban-board"></div>
    </section>

    <section class="card" id="task-section" hidden>
      <div id="task-active-banner"></div>
      <div class="section-toolbar">
        <h2>Zadania</h2>
        <button id="tf-toggle-btn" class="btn-add-toggle">＋ Dodaj zadanie</button>
      </div>
      <div id="tf-form-wrap" class="form-panel" hidden>
        <h3 id="tf-title">Nowe zadanie</h3>
        <form id="task-form">
          <input type="hidden" id="tf-id" />
          <div class="field">
            <label>Nazwa zadania</label>
            <input type="text" id="tf-name" required placeholder="np. Implementacja API" />
          </div>
          <div class="field">
            <label>Opis</label>
            <textarea id="tf-desc" placeholder="Opis zadania..."></textarea>
          </div>
          <div class="field-row">
            <div class="field">
              <label>Priorytet</label>
              <select id="tf-priority">
                <option value="low">Niski</option>
                <option value="medium" selected>Średni</option>
                <option value="high">Wysoki</option>
              </select>
            </div>
            <div class="field">
              <label>Szacowany czas (h)</label>
              <input type="number" id="tf-time" min="0" step="0.5" value="1" />
            </div>
          </div>
          <div class="btn-row">
            <button type="submit" id="tf-submit">Dodaj zadanie</button>
            <button type="button" id="tf-cancel">Anuluj</button>
          </div>
        </form>
      </div>
      <div id="task-board" class="kanban-board"></div>
    </section>
  </main>

  <div id="task-modal" class="modal-overlay" hidden>
    <div class="modal-box">
      <div class="modal-header">
        <h2>Szczegóły zadania</h2>
        <button id="modal-close" class="modal-close-btn">×</button>
      </div>
      <div id="modal-body"></div>
    </div>
  </div>

  <div id="notif-detail-modal" class="modal-overlay" hidden>
    <div class="modal-box">
      <div class="modal-header">
        <h2>Powiadomienie</h2>
        <button id="notif-detail-close-btn" class="modal-close-btn">×</button>
      </div>
      <div id="notif-detail-body"></div>
    </div>
  </div>

  <div id="toast-container" class="toast-container" aria-live="polite"></div>
`;

const loggedUser = userService.getLoggedUser();
document.getElementById('user-info')!.innerHTML =
  `<span class="user-chip">${userService.getFullName()} <em>(${userService.getRoleLabel(loggedUser.role)})</em></span>`;

function updateTopOffset(): void {
  const header = document.getElementById('app-header');
  const nav    = document.getElementById('app-nav');
  if (header && nav) {
    document.documentElement.style.setProperty(
      '--top-offset', `${header.offsetHeight + nav.offsetHeight}px`,
    );
  }
}
updateTopOffset();
window.addEventListener('resize', updateTopOffset);

const htmlEl = document.documentElement;

function applyTheme(dark: boolean): void {
  htmlEl.classList.toggle('dark', dark);
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = dark ? '☀️' : '🌙';
}

const savedTheme = localStorage.getItem('manage_me_theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(savedTheme ? savedTheme === 'dark' : prefersDark);

document.getElementById('theme-toggle')?.addEventListener('click', () => {
  const isDark = htmlEl.classList.contains('dark');
  localStorage.setItem('manage_me_theme', isDark ? 'light' : 'dark');
  applyTheme(!isDark);
});

setupNotificationsPanel(loggedUser.id);

onNotificationCreated((n) => {
  if (n.recipientId === loggedUser.id) {
    showNotificationToast(n);
    renderNotificationBadge();
  }
});

document.getElementById('nav-notif-btn')?.addEventListener('click', () => {
  (document.getElementById('notif-bell') as HTMLButtonElement).click();
});

function renderAll(): void {
  renderProjectList();
  renderStorySection();
  renderTaskSection();
}

setupProjectEvents(renderAll);
setupStoryEvents(renderAll);
setupTaskEvents(renderAll);
renderAll();
