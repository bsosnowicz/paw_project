import {
  getTasksByStory, createTask, updateTask, deleteTask,
  getTaskById, assignUserToTask, setTaskWorkedHours, completeTask,
} from '../api/taskApi';
import { getActiveStory } from '../api/activeStoryApi';
import { getStoryById } from '../api/storyApi';
import { userService } from '../api/UserService';
import { sendNotification } from '../api/notificationService';
import { Priority, Status } from '../types/Story';
import { escapeHtml, formatDate, formatDateTime, PRIORITY_LABEL, STATUS_LABEL } from '../utils';

let onStateChangeCb: () => void = () => {};

function openModal(taskId: string): void {
  const task = getTaskById(taskId);
  if (!task) return;

  const story = getStoryById(task.storyId);
  const owner = task.assignedUserId ? userService.getUserById(task.assignedUserId) : null;
  const ownerName = owner ? `${owner.firstName} ${owner.lastName} (${userService.getRoleLabel(owner.role)})` : '—';

  const assignable = userService.getAssignableUsers();
  const assignOptions = assignable
    .map(u => `<option value="${u.id}">${u.firstName} ${u.lastName} (${userService.getRoleLabel(u.role)})</option>`)
    .join('');

  const actionsHtml = task.status === 'todo'
    ? `<div class="modal-actions">
        <h4>Przypisz osobę</h4>
        <div class="field-row">
          <select id="assign-user-select">${assignOptions}</select>
          <button id="btn-assign-user" data-id="${task.id}">Przypisz</button>
        </div>
      </div>`
    : task.status === 'doing'
    ? `<div class="modal-actions">
        <h4>Aktualizuj roboczogodziny</h4>
        <div class="field-row">
          <input type="number" id="worked-hours-input" min="0" step="0.5" value="${task.workedHours}" />
          <button id="btn-save-hours" data-id="${task.id}">Zapisz</button>
        </div>
        <button id="btn-complete-task" data-id="${task.id}" class="btn-done">Zakończ zadanie</button>
      </div>`
    : `<div class="modal-actions"><p class="done-note">Zadanie zakończone.</p></div>`;

  const body = document.getElementById('modal-body') as HTMLElement;
  body.innerHTML = `
    <div class="detail-grid">
      <div class="detail-row"><span class="detail-label">Nazwa</span><span>${escapeHtml(task.name)}</span></div>
      <div class="detail-row"><span class="detail-label">Opis</span><span>${escapeHtml(task.description)}</span></div>
      <div class="detail-row"><span class="detail-label">Priorytet</span>
        <span class="badge-priority priority-${task.priority}">${PRIORITY_LABEL[task.priority]}</span></div>
      <div class="detail-row"><span class="detail-label">Stan</span>
        <span class="status-chip status-${task.status}">${STATUS_LABEL[task.status]}</span></div>
      <div class="detail-row"><span class="detail-label">Historyjka</span>
        <span>${story ? escapeHtml(story.name) : '—'}</span></div>
      <div class="detail-row"><span class="detail-label">Szac. czas</span><span>${task.estimatedTime} h</span></div>
      <div class="detail-row"><span class="detail-label">Roboczogodziny</span><span>${task.workedHours} h</span></div>
      <div class="detail-row"><span class="detail-label">Przypisana osoba</span><span>${ownerName}</span></div>
      <div class="detail-row"><span class="detail-label">Data dodania</span><span>${formatDate(task.createdAt)}</span></div>
      <div class="detail-row"><span class="detail-label">Data startu</span>
        <span>${task.startedAt ? formatDateTime(task.startedAt) : '—'}</span></div>
      <div class="detail-row"><span class="detail-label">Data zakończenia</span>
        <span>${task.finishedAt ? formatDateTime(task.finishedAt) : '—'}</span></div>
    </div>
    ${actionsHtml}
  `;

  const modal = document.getElementById('task-modal') as HTMLElement;
  modal.hidden = false;

  document.getElementById('btn-assign-user')?.addEventListener('click', () => {
    const select = document.getElementById('assign-user-select') as HTMLSelectElement;
    const assignedUserId = select.value;
    assignUserToTask(task.id, assignedUserId);

    sendNotification(
      'Przypisanie do zadania',
      `Zostałeś przypisany do zadania "${task.name}"`,
      'high',
      assignedUserId,
    );
    const story = getStoryById(task.storyId);
    if (story && story.ownerId !== assignedUserId) {
      sendNotification(
        'Zadanie rozpoczęte',
        `Zadanie "${task.name}" w historyjce "${story.name}" zostało rozpoczęte`,
        'low',
        story.ownerId,
      );
    }

    closeModal();
    onStateChangeCb();
  });

  document.getElementById('btn-save-hours')?.addEventListener('click', () => {
    const input = document.getElementById('worked-hours-input') as HTMLInputElement;
    setTaskWorkedHours(task.id, parseFloat(input.value) || 0);
    closeModal();
    onStateChangeCb();
  });

  document.getElementById('btn-complete-task')?.addEventListener('click', () => {
    completeTask(task.id);
    const story = getStoryById(task.storyId);
    if (story) {
      sendNotification(
        'Zadanie zakończone',
        `Zadanie "${task.name}" w historyjce "${story.name}" zostało ukończone`,
        'medium',
        story.ownerId,
      );
    }
    closeModal();
    onStateChangeCb();
  });
}

function closeModal(): void {
  const modal = document.getElementById('task-modal') as HTMLElement;
  modal.hidden = true;
}

export function renderTaskSection(): void {
  const section = document.getElementById('task-section') as HTMLElement;
  const activeStory = getActiveStory();

  if (!activeStory) {
    section.hidden = true;
    return;
  }

  section.hidden = false;

  const banner = document.getElementById('task-active-banner') as HTMLElement;
  banner.innerHTML = `
    <div class="active-banner">
      <span>Aktywna historyjka:</span>
      <strong>${escapeHtml(activeStory.name)}</strong>
      <span class="status-chip status-${activeStory.status}">${STATUS_LABEL[activeStory.status]}</span>
    </div>
  `;

  const board  = document.getElementById('task-board') as HTMLElement;
  const tasks  = getTasksByStory(activeStory.id);

  const groups: Record<Status, typeof tasks> = { todo: [], doing: [], done: [] };
  tasks.forEach(t => groups[t.status].push(t));

  board.innerHTML = '';
  const statuses: Status[] = ['todo', 'doing', 'done'];

  statuses.forEach(status => {
    const col = document.createElement('div');
    col.className = 'kanban-col';

    const count = groups[status].length;
    col.innerHTML = `
      <h4 class="col-header status-${status}">
        <span>${STATUS_LABEL[status]}</span>
        ${count > 0 ? `<span class="col-count">${count}</span>` : ''}
      </h4>
    `;

    if (count === 0) {
      col.innerHTML += '<p class="empty">Brak zadań</p>';
    } else {
      groups[status].forEach(task => {
        const assignedUser = task.assignedUserId ? userService.getUserById(task.assignedUserId) : null;
        const card = document.createElement('div');
        card.className = `kanban-card priority-border-${task.priority}`;
        card.innerHTML = `
          <div class="card-header">
            <strong>${escapeHtml(task.name)}</strong>
            <span class="badge-priority priority-${task.priority}">${PRIORITY_LABEL[task.priority]}</span>
          </div>
          ${assignedUser
            ? `<div class="card-user">👤 ${escapeHtml(assignedUser.firstName)} ${escapeHtml(assignedUser.lastName)}</div>`
            : ''}
          <div class="card-meta">${task.estimatedTime}h szac. · ${task.workedHours}h wyk.</div>
          <div class="card-actions">
            <button class="btn-task-detail" data-id="${task.id}">Szczegóły</button>
            <button class="btn-edit-task" data-id="${task.id}">Edytuj</button>
            <button class="btn-delete-task" data-id="${task.id}">Usuń</button>
          </div>
        `;
        col.appendChild(card);
      });
    }

    board.appendChild(col);
  });
}

export function setupTaskEvents(onStateChange: () => void): void {
  onStateChangeCb = onStateChange;

  const form = document.getElementById('task-form') as HTMLFormElement;
  const idInput = document.getElementById('tf-id') as HTMLInputElement;
  const nameInput = document.getElementById('tf-name') as HTMLInputElement;
  const descInput = document.getElementById('tf-desc') as HTMLTextAreaElement;
  const prioritySelect = document.getElementById('tf-priority') as HTMLSelectElement;
  const timeInput = document.getElementById('tf-time') as HTMLInputElement;
  const submitBtn = document.getElementById('tf-submit') as HTMLButtonElement;
  const cancelBtn = document.getElementById('tf-cancel') as HTMLButtonElement;
  const title = document.getElementById('tf-title') as HTMLElement;
  const board = document.getElementById('task-board') as HTMLElement;
  const modalClose = document.getElementById('modal-close') as HTMLButtonElement;
  const modal = document.getElementById('task-modal') as HTMLElement;
  const formWrap = document.getElementById('tf-form-wrap') as HTMLElement;
  const toggleBtn = document.getElementById('tf-toggle-btn') as HTMLButtonElement;

  function openForm(): void {
    formWrap.hidden = false;
    toggleBtn.textContent = '✕ Zamknij';
  }

  function closeForm(): void {
    formWrap.hidden = true;
    toggleBtn.textContent = '＋ Dodaj zadanie';
  }

  function resetForm(): void {
    idInput.value = '';
    nameInput.value = '';
    descInput.value = '';
    prioritySelect.value = 'medium';
    timeInput.value = '1';
    submitBtn.textContent = 'Dodaj zadanie';
    title.textContent = 'Nowe zadanie';
  }

  toggleBtn.addEventListener('click', () => {
    if (formWrap.hidden) {
      openForm();
      nameInput.focus();
    } else {
      resetForm();
      closeForm();
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const activeStory = getActiveStory();
    if (!activeStory) return;

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const priority = prioritySelect.value as Priority;
    const estimatedTime = parseFloat(timeInput.value) || 0;
    const id = idInput.value;

    if (id) {
      updateTask(id, name, description, priority, estimatedTime);
    } else {
      createTask(name, description, priority, activeStory.id, estimatedTime);
      const story = getStoryById(activeStory.id);
      if (story) {
        sendNotification(
          'Nowe zadanie w historyjce',
          `Dodano zadanie "${name}" do historyjki "${story.name}"`,
          'medium',
          story.ownerId,
        );
      }
    }

    resetForm();
    closeForm();
    onStateChange();
  });

  cancelBtn.addEventListener('click', () => {
    resetForm();
    closeForm();
  });

  board.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const id = target.dataset.id as string;

    if (target.classList.contains('btn-task-detail')) {
      openModal(id);
      return;
    }
    if (target.classList.contains('btn-delete-task')) {
      if (!confirm('Czy na pewno chcesz usunąć to zadanie?')) return;
      const taskToDelete = getTaskById(id);
      if (taskToDelete) {
        const story = getStoryById(taskToDelete.storyId);
        if (story) {
          sendNotification(
            'Zadanie usunięte',
            `Zadanie "${taskToDelete.name}" zostało usunięte z historyjki "${story.name}"`,
            'medium',
            story.ownerId,
          );
        }
      }
      deleteTask(id);
      onStateChange();
      return;
    }
    if (target.classList.contains('btn-edit-task')) {
      const activeStory = getActiveStory();
      if (!activeStory) return;
      const task = getTasksByStory(activeStory.id).find(t => t.id === id);
      if (!task) return;
      idInput.value = task.id;
      nameInput.value = task.name;
      descInput.value = task.description;
      prioritySelect.value = task.priority;
      timeInput.value = String(task.estimatedTime);
      submitBtn.textContent = 'Zapisz zmiany';
      title.textContent = 'Edytuj zadanie';
      openForm();
      formWrap.scrollIntoView({ behavior: 'smooth' });
      nameInput.focus();
    }
  });

  modalClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}
