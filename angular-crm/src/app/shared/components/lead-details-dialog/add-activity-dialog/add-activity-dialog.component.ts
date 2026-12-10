import { Component, Inject, OnInit, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';

import { UsersService } from '../../../../core/users/users.service';
import { CreateLeadActivityPayload } from '../../../../models/activity.model';
import { TenantUser } from '../../../../models/tenant.model';

export interface AddActivityDialogData {
  leadId: string;
  defaultResponsibleUserId: string;
  // Admin, gerente e analista podem passar a atividade para outro vendedor; vendedor não.
  canChooseResponsible: boolean;
}

const pad = (value: number): string => String(value).padStart(2, '0');

// Data de hoje (AAAA-MM-DD) e a próxima hora cheia (HH:00), no horário do navegador.
const defaultDateTime = (): { date: string; time: string } => {
  const next = new Date();
  next.setHours(next.getHours() + 1, 0, 0, 0);

  return {
    date: `${next.getFullYear()}-${pad(next.getMonth() + 1)}-${pad(next.getDate())}`,
    time: `${pad(next.getHours())}:00`,
  };
};

// "Adicionar atividade" do Lead: título, data, hora e observação — ex.: retornar ao cliente.
@Component({
  selector: 'app-add-activity-dialog',
  standalone: true,
  imports: [ReactiveFormsModule, MatButtonModule, MatDialogModule, MatFormFieldModule, MatInputModule, MatSelectModule],
  templateUrl: './add-activity-dialog.component.html',
  styleUrl: './add-activity-dialog.component.scss',
})
export class AddActivityDialogComponent implements OnInit {
  readonly users = signal<TenantUser[]>([]);
  readonly form;

  constructor(
    @Inject(MAT_DIALOG_DATA) readonly data: AddActivityDialogData,
    private readonly dialogRef: MatDialogRef<AddActivityDialogComponent, CreateLeadActivityPayload>,
    private readonly formBuilder: FormBuilder,
    private readonly usersService: UsersService,
  ) {
    const { date, time } = defaultDateTime();

    this.form = this.formBuilder.nonNullable.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      date: [date, Validators.required],
      time: [time, Validators.required],
      responsibleUserId: [data.defaultResponsibleUserId, Validators.required],
      notes: [''],
    });
  }

  ngOnInit(): void {
    if (this.data.canChooseResponsible) {
      this.usersService.list().subscribe({
        next: (users) => this.users.set(users.filter((user) => user.status === 'ACTIVE')),
        error: () => this.users.set([]),
      });
    }
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const { title, date, time, responsibleUserId, notes } = this.form.getRawValue();
    // Data + hora locais → ISO (UTC), como o backend guarda.
    const dueDate = new Date(`${date}T${time}:00`).toISOString();

    this.dialogRef.close({
      leadId: this.data.leadId,
      responsibleUserId,
      title: title.trim(),
      dueDate,
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    });
  }
}
