const MONTH_NAMES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const pad = (value: number): string => String(value).padStart(2, '0');

// Mês corrente ("YYYY-MM") pelo relógio do navegador (o usuário está no Brasil).
export const currentMonth = (now: Date = new Date()): string => `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;

export const shiftMonth = (month: string, delta: number): string => {
  const date = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + delta, 1);

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;
};

// "2026-12" → "Dezembro de 2026"
export const monthName = (month: string): string =>
  `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} de ${month.slice(0, 4)}`;
