import { Activity } from '../../models/activity.model';
import { Lead } from '../../models/lead.model';

export type CalendarView = 'week' | 'month';

export interface CalendarDay {
  key: string;
  date: Date;
  weekday: string;
  dayNumber: number;
  inPeriod: boolean;
  isToday: boolean;
  leads: Lead[];
  activities: Activity[];
  // Intensidade da cor pelo número de leads do dia (0 = sem leads).
  intensity: number;
}

const WEEKDAYS = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const DAYS_IN_WEEK = 7;
const MIN_INTENSITY = 0.12;
const INTENSITY_RANGE = 0.6;

export const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const addDays = (date: Date, days: number): Date => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

const startOfWeek = (date: Date): Date => addDays(date, -date.getDay());

const groupByDay = <T>(items: T[], dateOf: (item: T) => string): Map<string, T[]> => {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const key = dayKey(new Date(dateOf(item)));
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return groups;
};

// Dias exibidos: a semana do dia âncora (domingo a sábado) ou o mês dele completo em semanas
// inteiras (dias de fora do mês aparecem apagados).
const visibleDays = (view: CalendarView, anchor: Date): { days: Date[]; inPeriod: (date: Date) => boolean } => {
  if (view === 'week') {
    const start = startOfWeek(anchor);

    return { days: Array.from({ length: DAYS_IN_WEEK }, (_, index) => addDays(start, index)), inPeriod: () => true };
  }

  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const last = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0);
  const start = startOfWeek(first);
  const total = Math.ceil((last.getDate() + first.getDay()) / DAYS_IN_WEEK) * DAYS_IN_WEEK;

  return {
    days: Array.from({ length: total }, (_, index) => addDays(start, index)),
    inPeriod: (date) => date.getMonth() === anchor.getMonth(),
  };
};

export const buildCalendar = (
  view: CalendarView,
  anchor: Date,
  leads: Lead[],
  activities: Activity[],
): CalendarDay[] => {
  const leadsByDay = groupByDay(leads, (lead) => lead.createdAt);
  const activitiesByDay = groupByDay(activities, (activity) => activity.dueDate);
  const { days, inPeriod } = visibleDays(view, anchor);
  const todayKey = dayKey(new Date());
  const maxLeads = Math.max(1, ...days.map((date) => leadsByDay.get(dayKey(date))?.length ?? 0));

  return days.map((date) => {
    const key = dayKey(date);
    const dayLeads = leadsByDay.get(key) ?? [];

    return {
      key,
      date,
      weekday: WEEKDAYS[date.getDay()],
      dayNumber: date.getDate(),
      inPeriod: inPeriod(date),
      isToday: key === todayKey,
      leads: dayLeads,
      activities: activitiesByDay.get(key) ?? [],
      intensity: dayLeads.length === 0 ? 0 : MIN_INTENSITY + (dayLeads.length / maxLeads) * INTENSITY_RANGE,
    };
  });
};

// Avança/volta uma semana ou um mês a partir do dia âncora.
export const shiftAnchor = (view: CalendarView, anchor: Date, direction: 1 | -1): Date =>
  view === 'week'
    ? addDays(anchor, direction * DAYS_IN_WEEK)
    : new Date(anchor.getFullYear(), anchor.getMonth() + direction, 1);

export const periodLabel = (view: CalendarView, anchor: Date): string => {
  if (view === 'month') {
    return anchor.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  }

  const start = startOfWeek(anchor);
  const end = addDays(start, DAYS_IN_WEEK - 1);
  const format = (date: Date) => date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

  return `${format(start)} a ${format(end)}`;
};
