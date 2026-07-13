export function formatTime(iso: string, lang: 'en' | 'ar'): string {
  return new Date(iso).toLocaleTimeString(lang === 'ar' ? 'ar' : 'en', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatDate(iso: string | Date, lang: 'en' | 'ar'): string {
  return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar' : 'en', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortDate(iso: string | Date, lang: 'en' | 'ar'): string {
  return new Date(iso).toLocaleDateString(lang === 'ar' ? 'ar' : 'en', {
    month: 'short',
    day: 'numeric',
  });
}

export function toDatetimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function isoDay(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
