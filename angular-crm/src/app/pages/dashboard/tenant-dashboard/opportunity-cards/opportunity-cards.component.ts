import { Component, computed, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { OpportunityIndicatorKey, OpportunityIndicators } from '../../../../models/dashboard.model';

type Metric = {
  key: OpportunityIndicatorKey;
  title: string;
  value: number;
  percent: number;
  // true = melhorou, false = piorou, null = igual.
  good: boolean | null;
  barRatio: number;
};

// Para cada indicador: subir é bom ou ruim? (a flecha mostra bom/ruim, como nos cards do Dono:
// verde para cima = melhorou; vermelha para baixo = piorou).
const DEFINITIONS: { key: OpportunityIndicatorKey; title: string; goodWhenUp: boolean }[] = [
  { key: 'newOpportunities', title: 'Novas oportunidades', goodWhenUp: true },
  { key: 'forgotten', title: 'Oportunidades esquecidas', goodWhenUp: false },
  { key: 'withoutActivities', title: 'Oportunidades sem atividades', goodWhenUp: false },
  { key: 'overdueActivities', title: 'Oportunidades com atividades atrasadas', goodWhenUp: false },
  { key: 'upcomingActivities', title: 'Oportunidades com atividades em andamento', goodWhenUp: true },
  { key: 'activitiesToday', title: 'Oportunidades com atividades para hoje', goodWhenUp: true },
];

const PAIR_SIZE = 2;
const FULL_PERCENT = 100;

const percentChange = (current: number, previous: number): number => {
  if (previous === 0) {
    return current > 0 ? FULL_PERCENT : 0;
  }

  return Math.round(((current - previous) / previous) * FULL_PERCENT);
};

// Três cards com dois indicadores cada, comparando com o período anterior. Clicar num
// indicador abre a lista dos leads que ele conta.
@Component({
  selector: 'app-opportunity-cards',
  standalone: true,
  imports: [MatIconModule],
  templateUrl: './opportunity-cards.component.html',
  styleUrl: './opportunity-cards.component.scss',
})
export class OpportunityCardsComponent {
  readonly data = input.required<OpportunityIndicators>();
  readonly selected = output<{ title: string; leadIds: string[] }>();

  readonly pairs = computed<Metric[][]>(() => {
    const indicators = this.data().indicators;
    const max = Math.max(1, ...DEFINITIONS.map((definition) => indicators[definition.key].current));
    const metrics = DEFINITIONS.map(({ key, title, goodWhenUp }) => {
      const { current, previous } = indicators[key];
      const percent = percentChange(current, previous);

      return {
        key,
        title,
        value: current,
        percent: Math.abs(percent),
        good: percent === 0 ? null : percent > 0 === goodWhenUp,
        barRatio: current / max,
      };
    });

    return Array.from({ length: metrics.length / PAIR_SIZE }, (_, index) =>
      metrics.slice(index * PAIR_SIZE, index * PAIR_SIZE + PAIR_SIZE),
    );
  });

  open(metric: Metric): void {
    this.selected.emit({ title: metric.title, leadIds: this.data().indicators[metric.key].leadIds });
  }
}
