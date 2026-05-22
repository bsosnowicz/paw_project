import { Project } from '../types/Project';

const STORAGE_KEY = 'manage_me_projects';

function load(): Project[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function save(projects: Project[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
}

export function getAllProjects(): Project[] {
  return load();
}

export function getProjectById(id: string): Project | undefined {
  return load().find(p => p.id === id);
}

export function createProject(name: string, description: string): Project {
  const project: Project = { id: crypto.randomUUID(), name, description };
  save([...load(), project]);
  return project;
}

export function updateProject(id: string, name: string, description: string): Project | null {
  const projects = load();
  const i = projects.findIndex(p => p.id === id);
  if (i === -1) return null;
  projects[i] = { id, name, description };
  save(projects);
  return projects[i];
}

export function deleteProject(id: string): boolean {
  const projects = load();
  const before = projects.length;
  const filtered = projects.filter(p => p.id !== id);
  if (filtered.length === before) return false;
  save(filtered);
  return true;
}
