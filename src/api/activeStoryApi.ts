import { Story } from '../types/Story';
import { getStoryById } from './storyApi';

const KEY = 'manage_me_active_story';

export function getActiveStoryId(): string | null {
  return localStorage.getItem(KEY);
}

export function getActiveStory(): Story | null {
  const id = getActiveStoryId();
  return id ? (getStoryById(id) ?? null) : null;
}

export function setActiveStory(id: string): void {
  localStorage.setItem(KEY, id);
}

export function clearActiveStory(): void {
  localStorage.removeItem(KEY);
}
