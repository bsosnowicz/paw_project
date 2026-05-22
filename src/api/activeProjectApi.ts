import { Project } from '../types/Project';
import { getProjectById } from './projectApi';

const KEY = 'manage_me_active_project';

export function getActiveProjectId(): string | null {
  return localStorage.getItem(KEY);
}

export function getActiveProject(): Project | null {
  const id = getActiveProjectId();
  return id ? (getProjectById(id) ?? null) : null;
}

export function setActiveProject(id: string): void {
  localStorage.setItem(KEY, id);
}

export function clearActiveProject(): void {
  localStorage.removeItem(KEY);
}
