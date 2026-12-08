import { VetAppointment } from "../types";

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "--:--";
  return date.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatRelativeDayTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  );
  const startOfTarget = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate()
  );
  const diffDays = Math.round(
    (startOfToday.getTime() - startOfTarget.getTime()) / (1000 * 60 * 60 * 24)
  );
  const timeStr = formatTimeShort(iso);

  if (diffDays === 0) return timeStr;
  if (diffDays === 1) return `Hier ${timeStr}`;
  if (diffDays > 1 && diffDays < 7) {
    const weekday = date.toLocaleDateString("fr-FR", { weekday: "short" });
    return `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} ${timeStr}`;
  }
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}

export function formatTimeAgo(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "récemment";
  const diffMs = Math.max(0, Date.now() - date.getTime());
  const diffMinutes = Math.floor(diffMs / 60000);
  if (diffMinutes < 1) return "à l'instant";
  if (diffMinutes < 60) return `il y a ${diffMinutes} min`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `il y a ${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  return `il y a ${diffDays}j`;
}

export function formatNextMealWindow(iso: string): {
  isSatiated: boolean;
  nextHourLabel: string;
  morningLabel: string;
} {
  const lastDate = new Date(iso);
  if (Number.isNaN(lastDate.getTime())) {
    return { isSatiated: false, nextHourLabel: "maintenant", morningLabel: "" };
  }
  const nextDate = new Date(lastDate.getTime() + 5 * 60 * 60 * 1000);
  const isSatiated = Date.now() < nextDate.getTime();
  const nextHourLabel = nextDate.toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
  });
  const timeStr = formatTimeShort(iso);
  const hour = lastDate.getHours();
  const period = hour < 12 ? "ce matin" : hour < 18 ? "cet après-midi" : "ce soir";
  const today = new Date();
  const isSameDay =
    today.getFullYear() === lastDate.getFullYear() &&
    today.getMonth() === lastDate.getMonth() &&
    today.getDate() === lastDate.getDate();

  return {
    isSatiated,
    nextHourLabel,
    morningLabel: isSameDay ? `${timeStr} ${period}` : formatRelativeDayTime(iso),
  };
}

export function formatDaysUntil(iso: string): string {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return "À venir";
  const now = new Date();
  const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  );
  const days = Math.round(
    (startTarget.getTime() - startNow.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (days <= 0) return "Aujourd'hui";
  if (days === 1) return "Demain";
  return `Dans ${days} jours`;
}

export function formatFullFrenchDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  const capitalized = formatted.charAt(0).toUpperCase() + formatted.slice(1);
  const time = date
    .toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
    .replace(":", "h");
  return `${capitalized} à ${time}`;
}

export function formatShortWeekdayTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const weekday = date.toLocaleDateString("fr-FR", { weekday: "long" });
  const capitalized = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const time = formatTimeShort(iso);
  return `${capitalized} à ${time}`;
}

export function formatFrenchDateOnly(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  const formatted = date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return formatted.replace(
    /([a-zàâäéèêëïîôöùûüç]+)/i,
    (m) => m.charAt(0).toUpperCase() + m.slice(1)
  );
}

export function downloadAppointmentIcs(appointment: VetAppointment): void {
  const start = new Date(appointment.dateIso);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  const toIcsDate = (d: Date) =>
    d.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

  const content = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Chat'Pitre//Flynn Vet Tracker//FR",
    "BEGIN:VEVENT",
    `UID:${appointment.id}@chatpitre.app`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:Flynn — ${appointment.title}`,
    `LOCATION:${appointment.clinicName}, ${appointment.address}`,
    `DESCRIPTION:${appointment.doctorName} — ${appointment.summary}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `rdv-flynn-${appointment.id}.ics`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
