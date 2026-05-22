import { Task } from '../types/Task';
import { Priority } from '../types/Story';
import { getStoryById, updateStoryStatus } from './storyApi';

const KEY = 'manage_me_tasks';

function load(): Task[] {
  return JSON.parse(localStorage.getItem(KEY) || '[]');
}

function save(tasks: Task[]) {
  localStorage.setItem(KEY, JSON.stringify(tasks));
}

export function getTasksByStory(storyId: string): Task[] {
  return load().filter(t => t.storyId === storyId);
}

export function getTaskById(id: string): Task | undefined {
  return load().find(t => t.id === id);
}

export function createTask(
  name: string, description: string, priority: Priority,
  storyId: string, estimatedTime: number,
): Task {
  const task: Task = {
    id: crypto.randomUUID(), name, description, priority, storyId, estimatedTime,
    status: 'todo', createdAt: new Date().toISOString(), workedHours: 0,
  };
  save([...load(), task]);
  return task;
}

export function updateTask(
  id: string, name: string, description: string,
  priority: Priority, estimatedTime: number,
): Task | null {
  const tasks = load();
  const i = tasks.findIndex(t => t.id === id);
  if (i === -1) return null;
  tasks[i] = { ...tasks[i], name, description, priority, estimatedTime };
  save(tasks);
  return tasks[i];
}

export function assignUserToTask(taskId: string, userId: string): Task | null {
  const tasks = load();
  const i = tasks.findIndex(t => t.id === taskId);
  if (i === -1) return null;

  const task = tasks[i];
  tasks[i] = {
    ...task, assignedUserId: userId, status: 'doing',
    startedAt: task.startedAt ?? new Date().toISOString(),
  };
  save(tasks);

  const story = getStoryById(task.storyId);
  if (story && story.status === 'todo') {
    updateStoryStatus(task.storyId, 'doing');
  }

  return tasks[i];
}

export function setTaskWorkedHours(id: string, hours: number): Task | null {
  const tasks = load();
  const i = tasks.findIndex(t => t.id === id);
  if (i === -1) return null;
  tasks[i] = { ...tasks[i], workedHours: hours };
  save(tasks);
  return tasks[i];
}

export function completeTask(id: string): Task | null {
  const tasks = load();
  const i = tasks.findIndex(t => t.id === id);
  if (i === -1) return null;

  tasks[i] = { ...tasks[i], status: 'done', finishedAt: new Date().toISOString() };
  save(tasks);

  const storyId = tasks[i].storyId;
  if (tasks.filter(t => t.storyId === storyId).every(t => t.status === 'done')) {
    updateStoryStatus(storyId, 'done');
  }

  return tasks[i];
}

export function deleteTask(id: string): boolean {
  const tasks = load();
  const filtered = tasks.filter(t => t.id !== id);
  if (filtered.length === tasks.length) return false;
  save(filtered);
  return true;
}
