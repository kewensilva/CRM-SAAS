import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, input, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Observable } from 'rxjs';

import { ActivitiesService } from '../../../../core/activities/activities.service';
import { SessionService } from '../../../../core/auth/session.service';
import { Activity, CreateLeadActivityPayload } from '../../../../models/activity.model';
import { Lead } from '../../../../models/lead.model';
import { AddActivityDialogComponent, AddActivityDialogData } from '../add-activity-dialog/add-activity-dialog.component';

type ActivityBadge = { label: string; tone: 'late' | 'today' | 'future' | 'done' | 'cancelled' };

const isOpen = (activity: Activity): boolean => activity.status === 'PENDING' || activity.status === 'IN_PROGRESS';

const sameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

// Atividades/tarefas do Lead (ex.: retornar ao cliente): pendentes primeiro, com Concluir — e
// Cancelar para admin/gerente (mesma regra do backend, activity.routes.ts).
@Component({
  selector: 'app-lead-activities',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule],
  templateUrl: './lead-activities.component.html',
  styleUrl: './lead-activities.component.scss',
})
export class LeadActivitiesComponent implements OnInit {
  readonly lead = input.required<Lead>();

  readonly activities = signal<Activity[]>([]);
  readonly loading = signal(true);
  readonly busyId = signal<string | null>(null);
  readonly errorMessage = signal<string | null>(null);

  readonly canCancel = computed(() => this.session.profile() !== 'USER');
  readonly sorted = computed(() =>
    [...this.activities()].sort(
      (a, b) => Number(isOpen(b)) - Number(isOpen(a)) || a.dueDate.localeCompare(b.dueDate),
    ),
  );

  constructor(
    private readonly activitiesService: ActivitiesService,
    private readonly session: SessionService,
    private readonly dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.load();
  }

  isOpen(activity: Activity): boolean {
    return isOpen(activity);
  }

  badge(activity: Activity): ActivityBadge {
    if (activity.status === 'COMPLETED') {
      return { label: 'Concluída', tone: 'done' };
    }
    if (activity.status === 'CANCELLED') {
      return { label: 'Cancelada', tone: 'cancelled' };
    }

    const due = new Date(activity.dueDate);
    const now = new Date();

    if (due < now) {
      return { label: 'Atrasada', tone: 'late' };
    }

    return sameDay(due, now) ? { label: 'Hoje', tone: 'today' } : { label: 'Agendada', tone: 'future' };
  }

  openAdd(): void {
    const lead = this.lead();
    const dialogRef = this.dialog.open<AddActivityDialogComponent, AddActivityDialogData, CreateLeadActivityPayload>(
      AddActivityDialogComponent,
      {
        data: {
          leadId: lead.id,
          defaultResponsibleUserId: lead.responsibleUserId,
          canChooseResponsible: this.session.profile() !== 'USER',
        },
      },
    );

    dialogRef.afterClosed().subscribe((payload) => {
      if (payload) {
        this.run(this.activitiesService.create(payload), null);
      }
    });
  }

  complete(activity: Activity): void {
    this.run(this.activitiesService.complete(activity.id), activity.id);
  }

  cancel(activity: Activity): void {
    if (window.confirm(`Cancelar a atividade "${activity.title}"?`)) {
      this.run(this.activitiesService.cancel(activity.id), activity.id);
    }
  }

  private load(): void {
    this.activitiesService.listByLead(this.lead().id).subscribe({
      next: (activities) => {
        this.activities.set(activities);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar as atividades.');
        this.loading.set(false);
      },
    });
  }

  private run(request: Observable<Activity>, busyId: string | null): void {
    this.busyId.set(busyId ?? 'new');
    this.errorMessage.set(null);
    request.subscribe({
      next: () => {
        this.busyId.set(null);
        this.load();
      },
      error: (error: unknown) => {
        this.busyId.set(null);
        this.errorMessage.set(
          (error as { error?: { message?: string } })?.error?.message ?? 'Não foi possível salvar a atividade.',
        );
      },
    });
  }
}
