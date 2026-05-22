import { Priority, Status } from './types/Story';

export const PRIORITY_LABEL: Record<Priority, string> = { low: 'Niski', medium: 'Średni', high: 'Wysoki' };
export const STATUS_LABEL:   Record<Status, string>   = { todo: 'Do zrobienia', doing: 'W trakcie', done: 'Zamknięte' };

export function escapeHtml(text: string): string {
  const div = document.createElement('div');
  div.appendChild(document.createTextNode(text));
  return div.innerHTML;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pl-PL');
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('pl-PL');
}
