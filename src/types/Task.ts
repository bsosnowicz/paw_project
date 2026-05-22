import { Priority, Status } from './Story';

export interface Task {
  id: string;
  name: string;
  description: string;
  priority: Priority;
  storyId: string;
  estimatedTime: number;
  status: Status;
  createdAt: string;
  startedAt?: string;
  finishedAt?: string;
  assignedUserId?: string;
  workedHours: number;
}
