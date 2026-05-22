import { getStoriesByProject, createStory, updateStory, deleteStory, getStoryById } from '../api/storyApi';
import { getActiveProject } from '../api/activeProjectApi';
import { getActiveStory, setActiveStory, clearActiveStory } from '../api/activeStoryApi';
import { userService } from '../api/UserService';
import { sendNotification } from '../api/notificationService';
import { Priority, Status } from '../types/Story';
import { escapeHtml, PRIORITY_LABEL, STATUS_LABEL } from '../utils';

export function renderStorySection(): void {
  const section = document.getElementById('story-section') as HTMLElement;
  const activeProject = getActiveProject();

  if (!activeProject) {
    section.hidden = true;
    return;
  }

  section.hidden = false;

  const banner = document.getElementById('story-active-banner') as HTMLElement;
  banner.innerHTML = `
    <div class="active-banner">
      <span>Aktywny projekt:</span>
      <strong>${escapeHtml(activeProject.name)}</strong>
    </div>
  `;

  const board = document.getElementById('story-board') as HTMLElement;
  const stories = getStoriesByProject(activeProject.id);
  const activeStoryId = getActiveStory()?.id ?? null;

  const groups: Record<Status, typeof stories> = { todo: [], doing: [], done: [] };
  stories.forEach(s => groups[s.status].push(s));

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
      col.innerHTML += '<p class="empty">Brak historyjek</p>';
    } else {
      groups[status].forEach(story => {
        const isActive = story.id === activeStoryId;
        const owner = userService.getUserById(story.ownerId);
        const ownerName = owner ? `${owner.firstName} ${owner.lastName}` : '—';
        const card = document.createElement('div');
        card.className = `kanban-card${isActive ? ' card-active' : ''}`;
        card.innerHTML = `
          <div class="card-header">
            <strong>${escapeHtml(story.name)}</strong>
            <span class="badge-priority priority-${story.priority}">${PRIORITY_LABEL[story.priority]}</span>
          </div>
          <p class="card-desc">${escapeHtml(story.description)}</p>
          <div class="card-user">👤 ${escapeHtml(ownerName)}</div>
          <div class="card-actions">
            <button class="btn-open-story${isActive ? ' btn-active-story' : ''}" data-id="${story.id}">
              ${isActive ? '✓ Otwarte' : 'Otwórz'}
            </button>
            <button class="btn-edit-story" data-id="${story.id}">Edytuj</button>
            <button class="btn-delete-story" data-id="${story.id}">Usuń</button>
          </div>
        `;
        col.appendChild(card);
      });
    }

    board.appendChild(col);
  });
}

export function setupStoryEvents(onStateChange: () => void): void {
  const form = document.getElementById('story-form') as HTMLFormElement;
  const idInput = document.getElementById('sf-id') as HTMLInputElement;
  const nameInput = document.getElementById('sf-name') as HTMLInputElement;
  const descInput = document.getElementById('sf-desc') as HTMLTextAreaElement;
  const prioritySelect = document.getElementById('sf-priority') as HTMLSelectElement;
  const ownerSelect = document.getElementById('sf-owner') as HTMLSelectElement;
  const statusSelect = document.getElementById('sf-status') as HTMLSelectElement;
  const statusWrap = document.getElementById('sf-status-wrap') as HTMLElement;
  const submitBtn = document.getElementById('sf-submit') as HTMLButtonElement;
  const cancelBtn = document.getElementById('sf-cancel') as HTMLButtonElement;
  const title = document.getElementById('sf-title') as HTMLElement;
  const board = document.getElementById('story-board') as HTMLElement;
  const formWrap = document.getElementById('sf-form-wrap') as HTMLElement;
  const toggleBtn = document.getElementById('sf-toggle-btn') as HTMLButtonElement;

  const loggedUser = userService.getLoggedUser();
  ownerSelect.innerHTML = userService.getAllUsers()
    .map(u => `<option value="${u.id}"${u.id === loggedUser.id ? ' selected' : ''}>
      ${u.firstName} ${u.lastName} (${userService.getRoleLabel(u.role)})
    </option>`)
    .join('');

  function openForm(): void {
    formWrap.hidden = false;
    toggleBtn.textContent = '✕ Zamknij';
  }

  function closeForm(): void {
    formWrap.hidden = true;
    toggleBtn.textContent = '＋ Dodaj historyjkę';
  }

  function resetForm(): void {
    idInput.value = '';
    nameInput.value = '';
    descInput.value = '';
    prioritySelect.value = 'medium';
    ownerSelect.value = loggedUser.id;
    statusSelect.value = 'todo';
    statusWrap.hidden = true;
    submitBtn.textContent = 'Dodaj historyjkę';
    title.textContent = 'Nowa historyjka';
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
    const activeProject = getActiveProject();
    if (!activeProject) return;

    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const priority = prioritySelect.value as Priority;
    const ownerId = ownerSelect.value;
    const id = idInput.value;

    if (id) {
      const oldStory = getStoryById(id);
      updateStory(id, name, description, priority, statusSelect.value as Status, ownerId);

      if (oldStory && oldStory.ownerId !== ownerId) {
        sendNotification(
          'Przypisanie do historyjki',
          `Zostałeś przypisany jako właściciel historyjki "${name}"`,
          'high',
          ownerId,
        );
      }
    } else {
      createStory(name, description, priority, activeProject.id, ownerId);

      if (ownerId !== loggedUser.id) {
        sendNotification(
          'Przypisanie do historyjki',
          `Zostałeś przypisany jako właściciel historyjki "${name}" w projekcie`,
          'high',
          ownerId,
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

    if (target.classList.contains('btn-open-story')) {
      const activeStory = getActiveStory();
      if (activeStory?.id === id) {
        clearActiveStory();
      } else {
        setActiveStory(id);
      }
      onStateChange();
      document.getElementById('task-section')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (target.classList.contains('btn-delete-story')) {
      if (!confirm('Czy na pewno chcesz usunąć tę historyjkę?')) return;
      if (getActiveStory()?.id === id) clearActiveStory();
      deleteStory(id);
      onStateChange();
      return;
    }

    if (target.classList.contains('btn-edit-story')) {
      const activeProject = getActiveProject();
      if (!activeProject) return;
      const story = getStoriesByProject(activeProject.id).find(s => s.id === id);
      if (!story) return;
      idInput.value = story.id;
      nameInput.value = story.name;
      descInput.value = story.description;
      prioritySelect.value = story.priority;
      ownerSelect.value = story.ownerId;
      statusSelect.value = story.status;
      statusWrap.hidden = false;
      submitBtn.textContent = 'Zapisz zmiany';
      title.textContent = 'Edytuj historyjkę';
      openForm();
      formWrap.scrollIntoView({ behavior: 'smooth' });
      nameInput.focus();
    }
  });
}
