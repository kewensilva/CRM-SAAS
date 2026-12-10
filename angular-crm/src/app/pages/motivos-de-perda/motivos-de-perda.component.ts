import { DatePipe } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { EMPTY, catchError, combineLatest, switchMap, tap } from 'rxjs';

import { ReportsService } from '../../core/reports/reports.service';
import { LostReasonsReport, ReportPeriod } from '../../models/report.model';

const toIsoDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

// Padrão: do dia 1 do mês corrente até hoje (mesmo de Relatórios).
const defaultPeriod = (): ReportPeriod => {
  const today = new Date();

  return { startDate: toIsoDay(new Date(today.getFullYear(), today.getMonth(), 1)), endDate: toIsoDay(today) };
};

const apiErrorMessage = (error: unknown, fallback: string): string =>
  (error as { error?: { message?: string } })?.error?.message ?? fallback;

// Relatório de motivos de perda: leads perdidos no período agrupados pelo motivo (gráfico de
// barras + tabela), filtro por vendedor e exportação para Excel. Só administrador, Analista e
// Owner dentro da base.
@Component({
  selector: 'app-motivos-de-perda',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, MatButtonModule, MatIconModule, MatTooltipModule],
  templateUrl: './motivos-de-perda.component.html',
  styleUrl: './motivos-de-perda.component.scss',
})
export class MotivosDePerdaComponent {
  readonly filterForm = new FormGroup({
    startDate: new FormControl(defaultPeriod().startDate, { nonNullable: true }),
    endDate: new FormControl(defaultPeriod().endDate, { nonNullable: true }),
    sellerId: new FormControl('', { nonNullable: true }),
  });

  readonly period = signal<ReportPeriod>(defaultPeriod());
  readonly sellerId = signal<string | null>(null);
  readonly periodError = signal<string | null>(null);
  readonly report = signal<LostReasonsReport | null>(null);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly exporting = signal(false);

  // Barras proporcionais ao motivo mais frequente.
  readonly maxCount = computed(() => Math.max(1, ...(this.report()?.reasons.map((row) => row.count) ?? [])));

  constructor(private readonly reportsService: ReportsService) {
    this.filterForm.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => this.applyFilters());

    // switchMap descarta a resposta de um filtro anterior ainda em voo.
    combineLatest([toObservable(this.period), toObservable(this.sellerId)])
      .pipe(
        tap(() => {
          this.loading.set(true);
          this.errorMessage.set(null);
        }),
        switchMap(([period, sellerId]) =>
          this.reportsService.getLostReasons(period, sellerId).pipe(
            catchError((error: unknown) => {
              this.errorMessage.set(apiErrorMessage(error, 'Não foi possível carregar o relatório.'));
              this.loading.set(false);

              return EMPTY;
            }),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((report) => {
        this.report.set(report);
        this.loading.set(false);
      });
  }

  barWidth(count: number): number {
    return (count / this.maxCount()) * 100;
  }

  formatCurrency(value: number): string {
    return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  exportExcel(): void {
    this.exporting.set(true);
    this.errorMessage.set(null);

    this.reportsService.exportLostReasons(this.period(), this.sellerId()).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `motivos-de-perda-${this.period().startDate}-a-${this.period().endDate}.xlsx`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: (error: unknown) => {
        this.exporting.set(false);
        this.errorMessage.set(apiErrorMessage(error, 'Não foi possível exportar o relatório.'));
      },
    });
  }

  // Só consulta com as duas datas preenchidas e em ordem; senão mantém o último período válido.
  private applyFilters(): void {
    const { startDate, endDate, sellerId } = this.filterForm.getRawValue();

    if (this.sellerId() !== (sellerId || null)) {
      this.sellerId.set(sellerId || null);
    }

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
