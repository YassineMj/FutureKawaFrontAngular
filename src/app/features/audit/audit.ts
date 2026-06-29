import { Component, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';

import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { AuditService } from '../../core/services/audit.service';
import { AuditEntry } from '../../core/models/audit.models';

@Component({
  selector: 'app-audit',
  standalone: true,
  imports: [DatePipe, TableModule, TagModule, ButtonModule, InputTextModule, ToastModule],
  providers: [MessageService],
  templateUrl: './audit.html',
  styleUrl: './audit.scss',
})
export class AuditComponent implements OnInit {
  private auditService = inject(AuditService);
  private toast = inject(MessageService);

  readonly entrees = signal<AuditEntry[]>([]);
  readonly loading = signal(false);

  ngOnInit(): void { this.charger(); }

  charger(): void {
    this.loading.set(true);
    this.auditService.consulter().subscribe({
      next: list => { this.entrees.set(list); this.loading.set(false); },
      error: () => { this.loading.set(false); this.erreur('Impossible de charger le journal'); },
    });
  }

  severiteResultat(r: string): 'success' | 'danger' | 'info' {
    if (r === 'OK') return 'success';
    if (r === 'REFUSE') return 'danger';
    return 'info';
  }

  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
