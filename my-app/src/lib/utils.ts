import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function localInputToUtc(localStr: string | undefined): string | undefined {
  if (!localStr) return undefined
  const [datePart, timePart] = localStr.split('T')
  const [year, month, day] = datePart.split('-').map(Number)
  const [hour = 0, minute = 0] = (timePart ?? '').split(':').map(Number)
  return new Date(year, month - 1, day, hour, minute).toISOString()
}

export function utcToLocalInput(utcStr: string | undefined): string {
  if (!utcStr) return ''
  const d = new Date(utcStr)
  if (isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}


export function formatDate(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(date));
}

export function formatDateTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function formatTime(date: string | Date | null | undefined): string {
  if (!date) return "—";
  return new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export const categoryColors: Record<string, string> = {
  Conference: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200",
  Workshop: "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200",
  Webinar: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200",
  Hackathon: "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200",
  Meetup: "bg-teal-100 text-teal-800 dark:bg-teal-900 dark:text-teal-200",
  Social: "bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200",
  Training: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200",
};

export const categoryValues: Record<string, number> = {
  Conference: 100000000,
  Workshop: 100000001,
  Webinar: 100000002,
  Hackathon: 100000003,
  Meetup: 100000004,
  Social: 100000005,
  Training: 100000006,
};

export const categoryLabels: Record<number, string> = Object.fromEntries(
  Object.entries(categoryValues).map(([k, v]) => [v, k])
);
