import { Notification, NotificationPriority } from '../types/Notification';

const STORAGE_KEY = 'manage_me_notifications';

function load(): Notification[] {
  return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
}

function save(items: Notification[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function getAllNotifications(): Notification[] {
  return load();
}

export function getNotificationsForUser(userId: string): Notification[] {
  return load()
    .filter(n => n.recipientId === userId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
}

export function getUnreadCount(userId: string): number {
  return load().filter(n => n.recipientId === userId && !n.isRead).length;
}

export function getNotificationById(id: string): Notification | undefined {
  return load().find(n => n.id === id);
}

export function createNotification(
  title: string, message: string, priority: NotificationPriority, recipientId: string,
): Notification {
  const n: Notification = {
    id: crypto.randomUUID(), title, message,
    date: new Date().toISOString(), priority, isRead: false, recipientId,
  };
  save([...load(), n]);
  return n;
}

export function markAsRead(id: string): void {
  const all = load();
  const i = all.findIndex(n => n.id === id);
  if (i !== -1) { all[i] = { ...all[i], isRead: true }; save(all); }
}

export function markAllAsRead(userId: string): void {
  save(load().map(n => n.recipientId === userId ? { ...n, isRead: true } : n));
}
