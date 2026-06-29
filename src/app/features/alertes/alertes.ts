import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import { AlerteService } from '../../core/services/alerte.service';
import { PaysService } from '../../core/services/pays.service';
import { AuthService } from '../../core/auth/auth.service';
import { Alerte } from '../../core/models/alerte.models';

@Component({
  selector: 'app-alertes',
  standalone: true,
  imports: [
    FormsModule, DatePipe,
    TableModule, ButtonModule, SelectModule, TagModule,
    ToastModule, TooltipModule, ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './alertes.html',
  styleUrl: './alertes.scss',
})
export class AlertesComponent implements OnInit {
  private alerteService = inject(AlerteService);
  private paysService = inject(PaysService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);

  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  readonly alertes = signal<Alerte[]>([]);
  readonly loading = signal(false);

  // Sélecteur de pays (filtré selon le rôle).
  readonly paysOptions = signal<{ label: string; value: string }[]>([]);
  readonly codesDisponibles = signal<string[]>([]);
  readonly selectedPays = signal<string>('');

  // Filtre par statut.
  readonly statutOptions = [
    { label: 'Toutes', value: 'TOUTES' },
    { label: 'Actives', value: 'ACTIVE' },
    { label: 'Acquittées', value: 'ACQUITTEE' },
    { label: 'Résolues', value: 'RESOLUE' },
  ];
  readonly filtreStatut = signal<string>('TOUTES');

  // Liste effectivement affichée (après filtre statut).
  readonly alertesFiltrees = computed(() => {
    const f = this.filtreStatut();
    const all = this.alertes();
    return f === 'TOUTES' ? all : all.filter(a => a.statut === f);
  });

  ngOnInit(): void {
    this.chargerPays();
  }

  chargerPays(): void {
    if (this.isSuperAdmin()) {
      this.paysService.lister().subscribe({
        next: list => {
          const dispo = list.filter(p => p.disponible).map(p => p.code);
          this.codesDisponibles.set(dispo);
          this.paysOptions.set([
            { label: 'Tous les pays', value: '*' },
            ...dispo.map(c => ({ label: c, value: c })),
          ]);
          this.selectedPays.set('*');
          this.charger();
        },
        error: () => this.erreur('Impossible de charger la liste des pays'),
      });
    } else {
      const monPays = this.auth.user()?.pays ?? '';
      this.codesDisponibles.set([monPays]);
      this.paysOptions.set([{ label: monPays, value: monPays }]);
      this.selectedPays.set(monPays);
      this.charger();
    }
  }

  changerPays(code: string): void {
    this.selectedPays.set(code);
    this.charger();
  }

  charger(): void {
    const sel = this.selectedPays();
    if (!sel) return;
    const codes = sel === '*' ? this.codesDisponibles() : [sel];
    if (codes.length === 0) { this.alertes.set([]); return; }

    this.loading.set(true);
    forkJoin(
      codes.map(c => this.alerteService.lister(c).pipe(catchError(() => of([] as Alerte[]))))
    ).subscribe({
      next: results => { this.alertes.set(results.flat()); this.loading.set(false); },
      error: () => { this.loading.set(false); this.erreur('Chargement des alertes impossible'); },
    });
  }

  // ---------- Actions ----------
  acquitter(a: Alerte): void {
    this.alerteService.acquitter(a.pays, a.id).subscribe({
      next: () => { this.succes('Alerte acquittée'); this.charger(); },
      error: e => this.erreur(e?.error?.message ?? 'Action impossible'),
    });
  }

  resoudre(a: Alerte): void {
    this.confirm.confirm({
      header: "Résoudre l'alerte",
      message: `Marquer l'alerte #${a.id} comme résolue ?`,
      icon: 'pi pi-check-circle',
      acceptLabel: 'Résoudre',
      rejectLabel: 'Annuler',
      accept: () => {
        this.alerteService.resoudre(a.pays, a.id).subscribe({
          next: () => { this.succes('Alerte résolue'); this.charger(); },
          error: e => this.erreur(e?.error?.message ?? 'Action impossible'),
        });
      },
    });
  }

  // ---------- Affichage ----------
  severite(statut: string): 'danger' | 'warn' | 'success' | 'info' {
    switch (statut) {
      case 'ACTIVE': return 'danger';
      case 'ACQUITTEE': return 'warn';
      case 'RESOLUE': return 'success';
      default: return 'info';
    }
  }

  private succes(detail: string) { this.toast.add({ severity: 'success', summary: 'Succès', detail, life: 3000 }); }
  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
