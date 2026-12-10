import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';

import { LeadsService } from '../../core/leads/leads.service';
import { Lead, LeadStatus } from '../../models/lead.model';
import {
  LEAD_DETAILS_DIALOG_CONFIG,
  LeadDetailsDialogComponent,
  LeadDetailsDialogData,
} from '../../shared/components/lead-details-dialog/lead-details-dialog.component';
import { LeadOriginBadgeComponent } from '../../shared/components/lead-origin-badge/lead-origin-badge.component';

type OpportunityStatus = 'OPEN' | 'WON' | 'LOST';
type StatusFilter = 'ALL' | OpportunityStatus;
type SortColumn = 'name' | 'email' | 'createdAt' | 'stage' | 'status' | 'closedAt';

const STAGE_LABELS: Record<LeadStatus, string> = {
  SEM_CONTATO: 'Sem contato',
  NAO_ATENDE: 'Não atende',
  EM_ANDAMENTO: 'Em andamento',
  VENDIDO: 'Vendido',
  PERDIDO: 'Perdido',
};

const STATUS_LABELS: Record<OpportunityStatus, string> = { OPEN: 'Em aberto', WON: 'Ganho', LOST: 'Perdido' };
const FILTER_LABELS: Record<StatusFilter, string> = { ALL: 'Todos', ...STATUS_LABELS };

const opportunityStatus = (lead: Lead): OpportunityStatus =>
  lead.status === 'VENDIDO' ? 'WON' : lead.status === 'PERDIDO' ? 'LOST' : 'OPEN';

// Data de ganho/perda: quando o lead foi fechado (negociação criada ao virar Vendido/Perdido).
const closedAt = (lead: Lead): string | null => (opportunityStatus(lead) === 'OPEN' ? null : (lead.deal?.createdAt ?? null));

// Busca sem diferenciar maiúsculas, acentos e formatação do telefone.
const normalize = (value: string | null | undefined): string =>
  (value ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const sortValue = (lead: Lead, column: SortColumn): string => {
  switch (column) {
    case 'name':
      return normalize(lead.name);
    case 'email':
      return normalize(lead.email);
    case 'createdAt':
      return lead.createdAt;
    case 'stage':
      return STAGE_LABELS[lead.status];
    case 'status':
      return STATUS_LABELS[opportunityStatus(lead)];
    case 'closedAt':
      return closedAt(lead) ?? '';
  }
};

// Oportunidades em lista (todos os leads): busca, filtro de status, ordenação por coluna,
// seleção e exportação para Excel dos marcados — ou de todos da lista filtrada.
@Component({
  selector: 'app-oportunidades',
  standalone: true,
  imports: [
    DatePipe,
    MatButtonModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatDialogModule,
    MatIconModule,
    MatTooltipModule,
    LeadOriginBadgeComponent,
  ],
  templateUrl: './oportunidades.component.html',
  styleUrl: './oportunidades.component.scss',
})
export class OportunidadesComponent implements OnInit {
  readonly loading = signal(true);
  readonly exporting = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly searchTerm = signal('');
  readonly statusFilter = signal<StatusFilter>('ALL');
  readonly sort = signal<{ column: SortColumn; direction: 1 | -1 }>({ column: 'createdAt', direction: -1 });
  readonly selectedIds = signal<Set<string>>(new Set());
  readonly statusFilters: StatusFilter[] = ['ALL', 'OPEN', 'WON', 'LOST'];
  readonly filterLabels = FILTER_LABELS;

  private readonly leads = signal<Lead[]>([]);

  readonly visibleLeads = computed(() => {
    const term = normalize(this.searchTerm().trim());
    const digits = term.replace(/\D/g, '');
    const status = this.statusFilter();
    const { column, direction } = this.sort();

    return this.leads()
      .filter((lead) => status === 'ALL' || opportunityStatus(lead) === status)
      .filter(
        (lead) =>
          !term ||
          normalize(lead.name).includes(term) ||
          normalize(lead.email).includes(term) ||
          (digits.length > 0 && (lead.phone ?? '').replace(/\D/g, '').includes(digits)),
      )
      .sort((a, b) => sortValue(a, column).localeCompare(sortValue(b, column), 'pt-BR') * direction);
  });

  readonly selectedVisibleCount = computed(
    () => this.visibleLeads().filter((lead) => this.selectedIds().has(lead.id)).length,
  );
  readonly allVisibleSelected = computed(
    () => this.visibleLeads().length > 0 && this.selectedVisibleCount() === this.visibleLeads().length,
  );

  constructor(
    private readonly leadsService: LeadsService,
    private readonly dialog: MatDialog,
  ) {}

  ngOnInit(): void {
    this.leadsService.list().subscribe({
      next: (leads) => {
        this.leads.set(leads);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar as oportunidades.');
        this.loading.set(false);
      },
    });
  }

  stageLabel(lead: Lead): string {
    return STAGE_LABELS[lead.status];
  }

  status(lead: Lead): OpportunityStatus {
    return opportunityStatus(lead);
  }

  statusLabel(lead: Lead): string {
    return STATUS_LABELS[opportunityStatus(lead)];
  }

  closedAt(lead: Lead): string | null {
    return closedAt(lead);
  }

  sortBy(column: SortColumn): void {
    const current = this.sort();

    this.sort.set({ column, direction: current.column === column ? (current.direction === 1 ? -1 : 1) : 1 });
  }

  sortIcon(column: SortColumn): string {
    const current = this.sort();

    if (current.column !== column) {
      return 'unfold_more';
    }

    return current.direction === 1 ? 'arrow_upward' : 'arrow_downward';
  }

  isSelected(lead: Lead): boolean {
    return this.selectedIds().has(lead.id);
  }

  toggle(lead: Lead): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);

      if (!next.delete(lead.id)) {
        next.add(lead.id);
      }

      return next;
    });
  }

  toggleAll(): void {
    const visibleIds = this.visibleLeads().map((lead) => lead.id);
    const selectAll = !this.allVisibleSelected();

    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      visibleIds.forEach((id) => (selectAll ? next.add(id) : next.delete(id)));

      return next;
    });
  }

  openDetails(lead: Lead): void {
    this.dialog.open(LeadDetailsDialogComponent, { ...LEAD_DETAILS_DIALOG_CONFIG, data: { lead } as LeadDetailsDialogData });
  }

  // Exporta os marcados que estão na lista; sem nenhum marcado, todos os da lista filtrada.
  exportExcel(): void {
    const selected = this.visibleLeads().filter((lead) => this.selectedIds().has(lead.id));
    const leads = selected.length > 0 ? selected : this.visibleLeads();

    if (leads.length === 0) {
      return;
    }

    this.exporting.set(true);
    this.errorMessage.set(null);
    this.leadsService.export(leads.map((lead) => lead.id), this.filterSummary(selected.length > 0)).subscribe({
      next: (blob) => {
        const url = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `oportunidades-${new Date().toISOString().slice(0, 10)}.xlsx`;
        link.click();
        window.URL.revokeObjectURL(url);
        this.exporting.set(false);
      },
      error: (error: unknown) => {
        this.exporting.set(false);
        this.errorMessage.set(
          (error as { error?: { message?: string } })?.error?.message ?? 'Não foi possível exportar as oportunidades.',
        );
      },
    });
  }

  private filterSummary(onlySelected: boolean): string {
    const parts = [`Status: ${FILTER_LABELS[this.statusFilter()]}`];

    if (this.searchTerm().trim()) {
      parts.push(`Busca: ${this.searchTerm().trim()}`);
    }

    if (onlySelected) {
      parts.push('Somente selecionados');
    }

    return parts.join(' · ');
  }
}
