import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { forkJoin } from 'rxjs';

import { LeadsService } from '../../../../core/leads/leads.service';
import { LeadHistoryEntry, LeadNote, LeadStatus } from '../../../../models/lead.model';

const STATUS_LABELS: Record<LeadStatus, string> = {
  SEM_CONTATO: 'Sem contato',
  NAO_ATENDE: 'Não atende',
  EM_ANDAMENTO: 'Em andamento',
  VENDIDO: 'Vendido',
  PERDIDO: 'Perdido',
};

type TimelineItem = { id: string; kind: 'note' | 'status'; date: string; title: string; author: string; content?: string };

const AUTOMATIC_AUTHOR = 'Integração automática';

// Observação + histórico do Lead numa linha do tempo só (mais recente em cima). Cada "Salvar"
// cria um item novo e limpa o campo, pronto para a próxima observação.
@Component({
  selector: 'app-lead-notes',
  standalone: true,
  imports: [DatePipe, ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatIconModule, MatInputModule],
  templateUrl: './lead-notes.component.html',
  styleUrl: './lead-notes.component.scss',
})
export class LeadNotesComponent implements OnInit {
  readonly leadId = input.required<string>();

  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly notes = signal<LeadNote[]>([]);
  readonly history = signal<LeadHistoryEntry[]>([]);
  readonly noteControl = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  readonly timeline = computed<TimelineItem[]>(() => {
    const noteItems = this.notes().map((note) => ({
      id: `note-${note.id}`,
      kind: 'note' as const,
      date: note.createdAt,
      title: 'Observação',
      author: note.author?.name ?? AUTOMATIC_AUTHOR,
      content: note.content,
    }));
    const statusItems = this.history().map((entry) => ({
      id: `status-${entry.id}`,
      kind: 'status' as const,
      date: entry.changedAt,
      title: entry.fromStatus
        ? `${STATUS_LABELS[entry.fromStatus]} → ${STATUS_LABELS[entry.toStatus]}`
        : `Lead criado (${STATUS_LABELS[entry.toStatus]})`,
      author: entry.changedByUser?.name ?? AUTOMATIC_AUTHOR,
    }));

    return [...noteItems, ...statusItems].sort((a, b) => b.date.localeCompare(a.date));
  });

  constructor(private readonly leadsService: LeadsService) {}

  ngOnInit(): void {
    forkJoin({ notes: this.leadsService.notes(this.leadId()), history: this.leadsService.history(this.leadId()) }).subscribe({
      next: ({ notes, history }) => {
        this.notes.set(notes);
        this.history.set(history);
        this.loading.set(false);
      },
      error: () => {
        this.errorMessage.set('Não foi possível carregar o histórico.');
        this.loading.set(false);
      },
    });
  }

  saveNote(): void {
    const content = this.noteControl.value.trim();

    if (!content) {
      this.noteControl.markAsTouched();
      return;
    }

    this.saving.set(true);
    this.errorMessage.set(null);
    this.leadsService.addNote(this.leadId(), content).subscribe({
      next: (note) => {
        this.notes.update((list) => [...list, note]);
        this.noteControl.reset('');
        this.saving.set(false);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.errorMessage.set(
          (error as { error?: { message?: string } })?.error?.message ?? 'Não foi possível salvar a observação.',
        );
      },
    });
  }
}
