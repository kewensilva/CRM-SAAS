import { Component, computed, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { OwnerMonthMetrics, OwnerMonthlyTenantCard } from '../../../../models/dashboard.model';

type MetricKey = keyof OwnerMonthMetrics;

type Comparison = {
  value: number;
  previous: number;
  percent: number;
  // true = melhorou, false = piorou, null = igual ao mês anterior.
  good: boolean | null;
};

type Stat = {
  title: string;
  tone: 'total' | 'qualified' | 'lost' | 'won';
  count: Comparison;
  money?: Comparison;
  hint?: string;
};

type CardView = { card: OwnerMonthlyTenantCard; stats: Stat[] };

const FULL_PERCENT = 100;

const percentChange = (current: number, previous: number): number => {
  if (previous === 0) {
    return current > 0 ? FULL_PERCENT : 0;
  }

  return Math.round(((current - previous) / previous) * FULL_PERCENT);
};

// A flecha mostra bom/ruim, não a direção: perdidos subindo = flecha vermelha para baixo.
const compare = (card: OwnerMonthlyTenantCard, key: MetricKey, goodWhenUp: boolean): Comparison => {
  const value = card.current[key];
  const previous = card.previous[key];
  const percent = percentChange(value, previous);

  return { value, previous, percent: Math.abs(percent), good: percent === 0 ? null : percent > 0 === goodWhenUp };
};

const buildStats = (card: OwnerMonthlyTenantCard): Stat[] => [
  { title: 'Total de leads', tone: 'total', count: compare(card, 'leads', true) },
  {
    title: 'Qualificados',
    tone: 'qualified',
    count: compare(card, 'qualified', true),
    hint: 'Leads que foram para Em andamento, Vendido ou Perdido pela primeira vez no mês',
  },
  { title: 'Perdidos', tone: 'lost', count: compare(card, 'lost', false), money: compare(card, 'lostValue', false) },
  { title: 'Ganhos', tone: 'won', count: compare(card, 'won', true), money: compare(card, 'wonValue', true) },
];

// Cards por empresa do Painel do Dono: o que aconteceu no mês escolhido, com % e flecha em
// relação ao mês anterior.
@Component({
  selector: 'app-owner-month-cards',
  standalone: true,
  imports: [NgTemplateOutlet, MatIconModule, MatTooltipModule],
  templateUrl: './owner-month-cards.component.html',
  styleUrl: './owner-month-cards.component.scss',
})
export class OwnerMonthCardsComponent {
  readonly cards = input.required<OwnerMonthlyTenantCard[]>();
  readonly previousMonthLabel = input.required<string>();

  readonly views = computed<CardView[]>(() => this.cards().map((card) => ({ card, stats: buildStats(card) })));

  formatCurrency(value: number): string {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  trendLabel(comparison: Comparison, money = false): string {
    const previous = money ? this.formatCurrency(comparison.previous) : comparison.previous;

    if (comparison.good === null) {
      return `Igual a ${this.previousMonthLabel()} (${previous})`;
    }

    return `${comparison.good ? 'Melhorou' : 'Piorou'} ${comparison.percent}% em relação a ${this.previousMonthLabel()} (${previous})`;
  }
}
