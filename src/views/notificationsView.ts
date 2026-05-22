import {
  getNotificationsForUser, getUnreadCount,
  markAsRead, markAllAsRead, getNotificationById,
} from '../api/notificationApi';
import { Notification } from '../types/Notification';
import { escapeHtml, formatDateTime, PRIORITY_LABEL } from '../utils';

let _userId = '';

export function renderNotificationBadge(): void {
  const count = getUnreadCount(_userId);
  const label = count > 99 ? '99+' : String(count);

  const bellBadge = document.getElementById('notif-badge') as HTMLElement;
  bellBadge.textContent = label;
  bellBadge.hidden = count === 0;

  const navBadge = document.getElementById('nav-notif-badge') as HTMLElement;
  if (navBadge) {
    navBadge.textContent = label;
    navBadge.hidden = count === 0;
  }
}

function renderNotifList(): void {
  const container = document.getElementById('notif-list-container') as HTMLElement;
  const notifications = getNotificationsForUser(_userId);

  if (notifications.length === 0) {
    container.innerHTML = '<p class="notif-empty">Brak powiadomień</p>';
    return;
  }

  container.innerHTML = notifications.map(n => `
    <div class="notif-item ${n.isRead ? 'notif-read' : 'notif-unread'}" data-id="${n.id}">
      <div class="notif-item-header">
        <span class="notif-title">${escapeHtml(n.title)}</span>
        <span class="notif-badge-priority notif-priority-${n.priority}">${PRIORITY_LABEL[n.priority]}</span>
      </div>
      <p class="notif-msg">${escapeHtml(n.message.slice(0, 80))}${n.message.length > 80 ? '…' : ''}</p>
      <div class="notif-meta">
        ${formatDateTime(n.date)}
        ${!n.isRead ? '<span class="notif-dot"></span>' : ''}
      </div>
      <div class="notif-item-actions">
        <button class="btn-notif-detail" data-id="${n.id}">Szczegóły</button>
        ${!n.isRead ? `<button class="btn-notif-read" data-id="${n.id}">Oznacz przeczytane</button>` : ''}
      </div>
    </div>
  `).join('');
}

function openDetailModal(id: string): void {
  const n = getNotificationById(id);
  if (!n) return;

  markAsRead(id);
  renderNotifList();
  renderNotificationBadge();

  const body = document.getElementById('notif-detail-body') as HTMLElement;
  body.innerHTML = `
    <div class="detail-grid">
      <div class="detail-row">
        <span class="detail-label">Tytuł</span>
        <span class="font-medium">${escapeHtml(n.title)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Priorytet</span>
        <span class="notif-badge-priority notif-priority-${n.priority}">${PRIORITY_LABEL[n.priority]}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Data</span>
        <span>${formatDateTime(n.date)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Status</span>
        <span class="${n.isRead ? 'text-gray-400 dark:text-gray-500' : 'text-indigo-600 dark:text-indigo-400 font-semibold'}">
          ${n.isRead ? 'Przeczytane' : 'Nieprzeczytane'}
        </span>
      </div>
    </div>
    <div class="px-5 pb-5">
      <p class="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-800 rounded-xl p-4 leading-relaxed">
        ${escapeHtml(n.message)}
      </p>
    </div>
  `;

  const modal = document.getElementById('notif-detail-modal') as HTMLElement;
  modal.hidden = false;
}

export function showNotificationToast(n: Notification): void {
  if (n.recipientId !== _userId) return;
  if (n.priority === 'low') return;

  const container = document.getElementById('toast-container') as HTMLElement;
  const toast = document.createElement('div');
  toast.className = `notif-toast notif-toast-${n.priority}`;
  toast.innerHTML = `
    <div class="notif-toast-header">
      <span class="notif-toast-title">${escapeHtml(n.title)}</span>
      <span class="notif-badge-priority notif-priority-${n.priority}">${PRIORITY_LABEL[n.priority]}</span>
      <button class="notif-toast-close">×</button>
    </div>
    <p class="notif-toast-msg">${escapeHtml(n.message)}</p>
  `;

  const closeBtn = toast.querySelector('.notif-toast-close') as HTMLButtonElement;
  closeBtn.addEventListener('click', () => toast.remove());

  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('notif-toast-hiding');
    setTimeout(() => toast.remove(), 400);
  }, 6000);
}

export function setupNotificationsPanel(userId: string): void {
  _userId = userId;

  const bell = document.getElementById('notif-bell') as HTMLButtonElement;
  const panel = document.getElementById('notif-panel') as HTMLElement;
  const backdrop = document.getElementById('notif-backdrop') as HTMLElement;
  const panelClose = document.getElementById('notif-panel-close-btn') as HTMLButtonElement;
  const markAllBtn = document.getElementById('notif-mark-all-btn') as HTMLButtonElement;
  const detailModal = document.getElementById('notif-detail-modal') as HTMLElement;
  const detailClose = document.getElementById('notif-detail-close-btn') as HTMLButtonElement;
  const listContainer = document.getElementById('notif-list-container') as HTMLElement;

  function openPanel(): void {
    panel.hidden = false;
    if (backdrop) backdrop.hidden = false;
    renderNotifList();
  }

  function closePanel(): void {
    panel.hidden = true;
    if (backdrop) backdrop.hidden = true;
  }

  bell.addEventListener('click', () => {
    if (panel.hidden) {
      openPanel();
    } else {
      closePanel();
    }
  });

  panelClose.addEventListener('click', closePanel);
  backdrop?.addEventListener('click', closePanel);

  markAllBtn.addEventListener('click', () => {
    markAllAsRead(_userId);
    renderNotifList();
    renderNotificationBadge();
  });

  listContainer.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const id = target.dataset.id;
    if (!id) return;

    if (target.classList.contains('btn-notif-detail')) {
      openDetailModal(id);
    }
    if (target.classList.contains('btn-notif-read')) {
      markAsRead(id);
      renderNotifList();
      renderNotificationBadge();
    }
  });

  detailClose.addEventListener('click', () => { detailModal.hidden = true; });
  detailModal.addEventListener('click', (e) => {
    if (e.target === detailModal) detailModal.hidden = true;
  });

  renderNotificationBadge();
}
