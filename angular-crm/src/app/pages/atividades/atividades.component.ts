import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { ActivitiesService } from '../../core/activities/activities.service';
import { LeadsService } from '../../core/leads/leads.service';
import { Activity } from '../../models/activity.model';
import { Lead } from '../../models/lead.model';
import {
  LeadsFilterDialogComponent,
  LeadsFilterDialogData,
} from '../../shared/components/leads-filter-dialog/leads-filter-dialog.component';
import { EMPTY_LEADS_FILTER, LeadsFilterValue, matchesLeadFilter } from '../../shared/utils/lead-filter.util';
import { CalendarDay, CalendarView, buildCalendar, periodLabel, shiftAnchor } from './calendar.util';
import { DayDetailsDialogComponent, DayDetailsDialogData } from './day-details-dialog/day-details-dialog.component';

const isSameMonth = (isoDate: string, year: number, month: number): boolean => {
  const date = new Date(isoDate);
  return date.getFullYear() === year && date.getMonth() === month;
};

@Component({
  selector: 'app-atividades',
  standalone: true,
  imports: [CommonModule, MatButtonToggleModule, MatDialogModule, MatIconModule, MatTooltipModule],
  templateUrl: './atividades.component.html',
  styleUrl: './atividades.component.scss',
})
export class AtividadesComponent implements OnInit {
  readonly allLeads = signal<Lead[]>([]);
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly filter = signal<LeadsFilterValue>(EMPTY_LEADS_FILTER);

  readonly leads = computed(() => this.allLeads().filter((lead) => matchesLeadFilter(lead, this.filter())));

  readonly totalInteressados = computed(() => this.leads().length);

  readonly novasOportunidadesMesAtual = computed(() => {
    const now = new Date();
    return this.leads().filter((lead) => isSameMonth(lead.createdAt, now.getFullYear(), now.getMonth())).length;
  });

  readonly oportunidadesMesAnterior = computed(() => {
    const now = new Date();
    const previousMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return this.leads().filter((lead) =>
      isSameMonth(lead.createdAt, previousMonthDate.getFullYear(), previousMonthDate.getMonth()),
    ).length;
  });

  readonly allActivities = signal<Activity[]>([]);
  readonly view = signal<CalendarView>('month');
  readonly anchor = signal(new Date());

  // Atividades só dos leads que a pessoa vê (o vendedor não vê a agenda dos leads dos outros).
  readonly activities = computed(() => {
    const visible = new Set(this.allLeads().map((lead) => lead.id));

    return this.allActivities().filter((activity) => activity.leadId !== null && visible.has(activity.leadId));
  });

  readonly calendar = computed(() => buildCalendar(this.view(), this.anchor(), this.leads(), this.activities()));
  readonly periodLabel = computed(() => periodLabel(this.view(), this.anchor()));

  constructor(
    private readonly leadsService: LeadsService,
    private readonly activitiesService: ActivitiesService,
    private readonly dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.leadsService.list().subscribe({
      next: (leads) => {
        this.allLeads.set(leads);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar os dados de atividades.');
        this.loading.set(false);
      },
    });

    // Sem atividades o calendário ainda mostra os leads — falha aqui não derruba a tela.
    this.activitiesService.list().subscribe({
      next: (activities) => this.allActivities.set(activities),
      error: () => this.allActivities.set([]),
    });
  }

  setView(view: CalendarView): void {
    this.view.set(view);
    this.anchor.set(new Date());
  }

  move(direction: 1 | -1): void {
    this.anchor.set(shiftAnchor(this.view(), this.anchor(), direction));
  }

  goToday(): void {
    this.anchor.set(new Date());
  }

  dayTooltip(day: CalendarDay): string {
    return `${day.leads.length} lead(s) e ${day.activities.length} atividade(s)`;
  }

  openDay(day: CalendarDay): void {
    this.dialog.open(DayDetailsDialogComponent, {
      width: '640px',
      maxWidth: '95vw',
      data: { date: day.date, leads: day.leads, activities: day.activities, allLeads: this.allLeads() } as DayDetailsDialogData,
    });
  }

  openFilter(): void {
    this.dialog
      .open(LeadsFilterDialogComponent, {
        data: { filter: this.filter() } as LeadsFilterDialogData,
      })
      .afterClosed()
      .subscribe((result: LeadsFilterValue | undefined) => {
        if (!result) {
          return;
        }
        this.filter.set(result);
      });
  }
}
