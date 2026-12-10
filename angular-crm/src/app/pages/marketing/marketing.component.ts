import { Component, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';

import { ReportPeriod } from '../../models/report.model';
import { GoogleAnalyticsReportComponent } from './google-analytics-report/google-analytics-report.component';

// "AAAA-MM-DD" no fuso do navegador — mesmo formato do <input type="date"> e da API.
const toIsoDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Padrão: do dia 1 do mês corrente até hoje (o mesmo de Relatórios).
const defaultPeriod = (): ReportPeriod => {
  const today = new Date();

  return { startDate: toIsoDay(new Date(today.getFullYear(), today.getMonth(), 1)), endDate: toIsoDay(today) };
};

// Painel > Marketing: dados do Google Analytics do cliente (saíram de Relatórios).
@Component({
  selector: 'app-marketing',
  standalone: true,
  imports: [ReactiveFormsModule, GoogleAnalyticsReportComponent],
  templateUrl: './marketing.component.html',
  styleUrl: './marketing.component.scss',
})
export class MarketingComponent {
  readonly periodForm = new FormGroup({
    startDate: new FormControl(defaultPeriod().startDate, { nonNullable: true }),
    endDate: new FormControl(defaultPeriod().endDate, { nonNullable: true }),
  });

  readonly period = signal<ReportPeriod>(defaultPeriod());
  readonly periodError = signal<string | null>(null);

  constructor() {
    this.periodForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.applyPeriod());
  }

  // Só troca o período quando as duas datas estão preenchidas e em ordem.
  private applyPeriod(): void {
    const { startDate, endDate } = this.periodForm.getRawValue();

    if (!startDate || !endDate) {
      this.periodError.set('Informe as duas datas.');
      return;
    }

    if (startDate > endDate) {
      this.periodError.set('A data inicial deve ser anterior ou igual à final.');
      return;
    }

    this.periodError.set(null);

    if (startDate !== this.period().startDate || endDate !== this.period().endDate) {
      this.period.set({ startDate, endDate });
    }
  }
}
