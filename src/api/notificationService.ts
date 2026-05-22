import { createNotification } from './notificationApi';
import { Notification, NotificationPriority } from '../types/Notification';

type Callback = (n: Notification) => void;

let onCreate: Callback | null = null;

export function onNotificationCreated(cb: Callback): void {
  onCreate = cb;
}

export function sendNotification(
  title: string,
  message: string,
  priority: NotificationPriority,
  recipientId: string,
): Notification {
  const n = createNotification(title, message, priority, recipientId);
  if (onCreate) onCreate(n);
  return n;
}
