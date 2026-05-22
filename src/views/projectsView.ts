import { getAllProjects, createProject, updateProject, deleteProject } from '../api/projectApi';
import { getActiveProject, setActiveProject, clearActiveProject } from '../api/activeProjectApi';
import { clearActiveStory } from '../api/activeStoryApi';
import { userService } from '../api/UserService';
import { sendNotification } from '../api/notificationService';
import { escapeHtml } from '../utils';

export function renderProjectList(): void {
  const list = document.getElementById('project-list') as HTMLUListElement;
  const projects = getAllProjects();
  const activeId = getActiveProject()?.id ?? null;

  list.innerHTML = '';

  if (projects.length === 0) {
    list.innerHTML = '<li class="empty">Brak projektów. Dodaj pierwszy!</li>';
    return;
  }

  projects.forEach(project => {
    const isActive = project.id === activeId;
    const li = document.createElement('li');
    li.className = `project-item${isActive ? ' project-active' : ''}`;
    li.innerHTML = `
      <div class="project-info">
        <strong>${escapeHtml(project.name)}</strong>
        ${isActive ? '<span class="badge-active">Aktywny</span>' : ''}
        <p>${escapeHtml(project.description)}</p>
      </div>
      <div class="project-actions">
        ${isActive
          ? '<button class="btn-deactivate" data-id="">Odznacz</button>'
          : `<button class="btn-activate" data-id="${project.id}">Ustaw aktywny</button>`}
        <button class="btn-edit-project" data-id="${project.id}">Edytuj</button>
        <button class="btn-delete-project" data-id="${project.id}">Usuń</button>
      </div>
    `;
    list.appendChild(li);
  });
}

export function setupProjectEvents(onStateChange: () => void): void {
  const form = document.getElementById('project-form') as HTMLFormElement;
  const idInput = document.getElementById('pf-id') as HTMLInputElement;
  const nameInput = document.getElementById('pf-name') as HTMLInputElement;
  const descInput = document.getElementById('pf-desc') as HTMLTextAreaElement;
  const submitBtn = document.getElementById('pf-submit') as HTMLButtonElement;
  const cancelBtn = document.getElementById('pf-cancel') as HTMLButtonElement;
  const title = document.getElementById('pf-title') as HTMLElement;
  const list = document.getElementById('project-list') as HTMLUListElement;

  function resetForm(): void {
    idInput.value = '';
    nameInput.value = '';
    descInput.value = '';
    submitBtn.textContent = 'Dodaj projekt';
    title.textContent = 'Nowy projekt';
    cancelBtn.hidden = true;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameInput.value.trim();
    const description = descInput.value.trim();
    const id = idInput.value;
    if (id) {
      updateProject(id, name, description);
    } else {
      createProject(name, description);
      userService.getAllUsers()
        .filter(u => u.role === 'admin')
        .forEach(admin => sendNotification(
          'Nowy projekt',
          `Utworzono nowy projekt: "${name}"`,
          'high',
          admin.id,
        ));
    }
    resetForm();
    onStateChange();
  });

  cancelBtn.addEventListener('click', resetForm);

  list.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    const id = target.dataset.id as string;

    if (target.classList.contains('btn-activate')) {
      setActiveProject(id);
      clearActiveStory();
      onStateChange();
      return;
    }
    if (target.classList.contains('btn-deactivate')) {
      clearActiveProject();
      clearActiveStory();
      onStateChange();
      return;
    }
    if (target.classList.contains('btn-delete-project')) {
      if (!confirm('Czy na pewno chcesz usunąć ten projekt?')) return;
      if (getActiveProject()?.id === id) { clearActiveProject(); clearActiveStory(); }
      deleteProject(id);
      onStateChange();
      return;
    }
    if (target.classList.contains('btn-edit-project')) {
      const project = getAllProjects().find(p => p.id === id);
      if (!project) return;
      idInput.value = project.id;
      nameInput.value = project.name;
      descInput.value = project.description;
      submitBtn.textContent = 'Zapisz zmiany';
      title.textContent = 'Edytuj projekt';
      cancelBtn.hidden = false;
      nameInput.focus();
      nameInput.scrollIntoView({ behavior: 'smooth' });
    }
  });
}
