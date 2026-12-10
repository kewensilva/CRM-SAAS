import { DatePipe } from '@angular/common';
import { Component, Inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';

import { Activity } from '../../../models/activity.model';
import { Lead } from '../../../models/lead.model';
import {
  LEAD_DETAILS_DIALOG_CONFIG,
  LeadDetailsDialogComponent,
  LeadDetailsDialogData,
} from '../../../shared/components/lead-details-dialog/lead-details-dialog.component';

export interface DayDetailsDialogData {
  date: Date;
  leads: Lead[];
  activities: Activity[];
  // Para achar o lead de cada atividade e abrir os detalhes dele.
  allLeads: Lead[];
}

const ACTIVITY_STATUS_LABELS: Record<Activity['status'], string> = {
  PENDING: 'Pendente',
  IN_PROGRESS: 'Pendente',
  COMPLETED: 'Concluída',
  CANCELLED: 'Cancelada',
};

// Clique em um dia do calendário: leads que entraram e atividades marcadas para aquele dia.
@Component({
  selector: 'app-day-details-dialog',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatDialogModule],
  templateUrl: './day-details-dialog.component.html',
  styleUrl: './day-details-dialog.component.scss',
})
export class DayDetailsDialogComponent {
  readonly statusLabels = ACTIVITY_STATUS_LABELS;
  // "quarta-feira, 10 de dezembro" (Intl do navegador; os pipes do Angular não estão em pt-BR).
  readonly title: string;

  constructor(
    @Inject(MAT_DIALOG_DATA) readonly data: DayDetailsDialogData,
    private readonly dialog: MatDialog,
  ) {
    this.title = data.date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
  }

  leadOf(activity: Activity): Lead | undefined {
    return this.data.allLeads.find((lead) => lead.id === activity.leadId);
  }

  openLead(lead: Lead | undefined): void {
    if (lead) {
      this.dialog.open(LeadDetailsDialogComponent, { ...LEAD_DETAILS_DIALOG_CONFIG, data: { lead } as LeadDetailsDialogData });
    }
  }
}
