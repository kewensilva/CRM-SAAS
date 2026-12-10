import { DatePipe } from '@angular/common';
import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatIconModule } from '@angular/material/icon';
import { EMPTY, Observable, Subject, catchError, switchMap } from 'rxjs';

import { ClientActivitySummary, ClientTenantActivityItem, ClientUserActivityItem } from '../../../models/dashboard.model';

const PERIOD_OPTIONS = [7, 30, 90] as const;
const DEFAULT_PERIOD_DAYS = 30;

const PROFILE_LABELS: Record<ClientUserActivityItem['profile'], string> = {
  TENANT_ADMIN: 'Administrador',
  MANAGER: 'Gerente',
  USER: 'Vendedor',
};

// Frequência dos clientes (administradores, gerentes e vendedores): uma linha por empresa que
// abre os usuários dela. Quem usa decide de onde vêm os dados (Dono: todas as empresas).
@Component({
  selector: 'app-client-activity',
  standalone: true,
  imports: [DatePipe, MatIconModule],
  templateUrl: './client-activity.component.html',
  styleUrl: './client-activity.component.scss',
})
export class ClientActivityComponent implements OnInit {
  readonly load = input.required<(days: number) => Observable<ClientActivitySummary>>();

  readonly periodOptions = PERIOD_OPTIONS;
  readonly profileLabels = PROFILE_LABELS;
  readonly periodDays = signal<number>(DEFAULT_PERIOD_DAYS);
  readonly tenants = signal<ClientTenantActivityItem[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);
  readonly expanded = signal<Set<string>>(new Set());

  // switchMap descarta a resposta de um período anterior ainda em voo.
  private readonly period$ = new Subject<number>();
  private readonly destroyRef = inject(DestroyRef);

  ngOnInit(): void {
    this.period$
      .pipe(
        switchMap((days) => {
          this.loading.set(true);
          this.error.set(null);

          return this.load()(days).pipe(
            catchError(() => {
              this.error.set('Não foi possível carregar a frequência dos clientes.');
              this.loading.set(false);

              return EMPTY;
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((summary) => {
        this.tenants.set(summary.tenants);
        this.loading.set(false);
      });

    this.period$.next(this.periodDays());
  }

  changePeriod(days: number): void {
    if (days !== this.periodDays()) {
      this.periodDays.set(days);
      this.period$.next(days);
    }
  }

  toggle(tenantId: string): void {
    const next = new Set(this.expanded());

    if (!next.delete(tenantId)) {
      next.add(tenantId);
    }

    this.expanded.set(next);
  }

  // Barra relativa à empresa com mais acessos no período (mínimo visível quando > 0).
  barWidth(accessCount: number): number {
    const max = Math.max(...this.tenants().map((tenant) => tenant.accessCount), 0);

    return max === 0 || accessCount === 0 ? 0 : Math.max(4, Math.round((accessCount / max) * 100));
  }
}
