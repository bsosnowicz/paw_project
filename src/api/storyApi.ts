import { Story, Priority, Status } from '../types/Story';

const STORAGE_KEY = 'manage_me_stories';

function load(): Story[] {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
}

function save(items: Story[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function getStoriesByProject(projectId: string): Story[] {
  return load().filter(s => s.projectId === projectId);
}

export function getStoryById(id: string): Story | undefined {
  return load().find(s => s.id === id);
}

export function createStory(
  name: string,
  description: string,
  priority: Priority,
  projectId: string,
  ownerId: string,
): Story {
  const story: Story = {
    id: crypto.randomUUID(), name, description, priority, projectId,
    createdAt: new Date().toISOString(), status: 'todo', ownerId,
  };
  save([...load(), story]);
  return story;
}

export function updateStory(
  id: string, name: string, description: string,
  priority: Priority, status: Status, ownerId?: string,
): Story | null {
  const stories = load();
  const idx = stories.findIndex(s => s.id === id);
  if (idx === -1) return null;
  stories[idx] = {
    ...stories[idx], name, description, priority, status,
    ...(ownerId ? { ownerId } : {}),
  };
  save(stories);
  return stories[idx];
}

export function updateStoryStatus(id: string, status: Status): void {
  const stories = load();
  const idx = stories.findIndex(s => s.id === id);
  if (idx === -1) return;
  stories[idx] = { ...stories[idx], status };
  save(stories);
}

export function deleteStory(id: string): boolean {
  const stories = load();
  const filtered = stories.filter(s => s.id !== id);
  if (filtered.length === stories.length) return false;
  save(filtered);
  return true;
}
