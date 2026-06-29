import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { SelectModule } from 'primeng/select';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { LotService } from '../../core/services/lot.service';
import { PaysService } from '../../core/services/pays.service';
import { ReferentielService } from '../../core/services/referentiel.service';
import { AuthService } from '../../core/auth/auth.service';
import { Lot, SEUIL_PEREMPTION_JOURS } from '../../core/models/lot.models';

@Component({
  selector: 'app-lots',
  standalone: true,
  imports: [
    FormsModule, ReactiveFormsModule, DatePipe,
    TableModule, ButtonModule, SelectModule, DialogModule,
    InputTextModule, TextareaModule, TagModule, ToastModule,
  ],
  providers: [MessageService],
  templateUrl: './lots.html',
  styleUrl: './lots.scss',
})
export class LotsComponent implements OnInit {
  private lotService = inject(LotService);
  private paysService = inject(PaysService);
  private ref = inject(ReferentielService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);

  readonly SEUIL = SEUIL_PEREMPTION_JOURS;
  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));
  readonly peutCreer = computed(() => this.auth.hasRole('SUPER_ADMIN', 'ADMIN_PAYS', 'OPERATEUR'));

  readonly lots = signal<Lot[]>([]);
  readonly loading = signal(false);

  // Sélecteur de pays
  readonly paysOptions = signal<{ label: string; value: string }[]>([]);
  readonly selectedPays = signal<string>('');

  // Filtres (côté front : le serveur ignore ?entrepotId)
  readonly entrepotFiltre = signal<number | 'TOUS'>('TOUS');
  readonly statutFiltre = signal<string>('TOUS');

  readonly entrepotOptions = computed(() => {
    const map = new Map<number, string>();
    this.lots().forEach(l => map.set(l.entrepotId, l.entrepotNom));
    return [{ label: 'Tous les entrepôts', value: 'TOUS' as const },
      ...[...map.entries()].map(([id, nom]) => ({ label: nom, value: id }))];
  });

  readonly statutOptions = computed(() => {
    const set = new Set(this.lots().map(l => l.statut));
    return [{ label: 'Tous les statuts', value: 'TOUS' },
      ...[...set].map(s => ({ label: s, value: s }))];
  });

  readonly lotsFiltres = computed(() => {
    const ent = this.entrepotFiltre();
    const st = this.statutFiltre();
    return this.lots().filter(l =>
      (ent === 'TOUS' || l.entrepotId === ent) &&
      (st === 'TOUS' || l.statut === st));
  });

  // KPIs
  readonly nbPerimes = computed(() => this.lots().filter(l => this.estPerime(l)).length);
  readonly nbASurveiller = computed(() =>
    this.lots().filter(l => !this.estPerime(l) && l.joursEnStock >= 300).length);

  // --- Dialogue de création ---
  readonly creationVisible = signal(false);
  readonly creating = signal(false);
  readonly expOptions = signal<{ label: string; value: number }[]>([]);
  readonly entOptions = signal<{ label: string; value: number }[]>([]);
  readonly form = this.fb.nonNullable.group({
    reference: ['', Validators.required],
    exploitationId: [null as number | null, Validators.required],
    entrepotId: [null as number | null, Validators.required],
    caracteristiquesQualite: [''],
  });

  ngOnInit(): void { this.chargerPays(); }

  chargerPays(): void {
    if (this.isSuperAdmin()) {
      this.paysService.lister().subscribe({
        next: list => {
          const dispo = list.filter(p => p.disponible).map(p => p.code);
          this.paysOptions.set(dispo.map(c => ({ label: c, value: c })));
          if (dispo.length) { this.selectedPays.set(dispo[0]); this.charger(); }
        },
        error: () => this.erreur('Impossible de charger les pays'),
      });
    } else {
      const monPays = this.auth.user()?.pays ?? '';
      this.paysOptions.set([{ label: monPays, value: monPays }]);
      this.selectedPays.set(monPays);
      this.charger();
    }
  }

  changerPays(code: string): void {
    this.selectedPays.set(code);
    this.entrepotFiltre.set('TOUS');
    this.statutFiltre.set('TOUS');
    this.charger();
  }

  charger(): void {
    const code = this.selectedPays();
    if (!code) return;
    this.loading.set(true);
    this.lotService.lister(code).subscribe({
      next: list => { this.lots.set(list); this.loading.set(false); },
      error: () => { this.loading.set(false); this.erreur('Chargement des lots impossible'); },
    });
  }

  // ----- Péremption -----
  estPerime(l: Lot): boolean {
    return l.statut === 'PERIME' || l.joursEnStock >= this.SEUIL;
  }
  pourcentage(l: Lot): number {
    return Math.min(100, Math.round((l.joursEnStock / this.SEUIL) * 100));
  }
  couleurBarre(l: Lot): 'rouge' | 'orange' | 'vert' {
    if (this.estPerime(l)) return 'rouge';
    if (l.joursEnStock >= 300) return 'orange';
    return 'vert';
  }
  severiteStatut(statut: string): 'success' | 'danger' | 'warn' {
    if (statut === 'CONFORME') return 'success';
    if (statut === 'PERIME') return 'danger';
    return 'warn';
  }

  // ----- Création -----
  ouvrirCreation(): void {
    this.form.reset({ reference: '', exploitationId: null, entrepotId: null, caracteristiquesQualite: '' });
    this.entOptions.set([]);
    this.ref.exploitations(this.selectedPays()).subscribe({
      next: list => this.expOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des exploitations impossible'),
    });
    this.creationVisible.set(true);
  }

  changerExploitationForm(id: number): void {
    this.form.controls.exploitationId.setValue(id);
    this.form.controls.entrepotId.setValue(null);
    this.entOptions.set([]);
    this.ref.entrepots(this.selectedPays(), id).subscribe({
      next: list => this.entOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des entrepôts impossible'),
    });
  }

  soumettreCreation(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.creating.set(true);
    this.lotService.creer(this.selectedPays(), {
      reference: v.reference,
      exploitationId: v.exploitationId!,
      entrepotId: v.entrepotId!,
      caracteristiquesQualite: v.caracteristiquesQualite || null,
    }).subscribe({
      next: () => {
        this.creating.set(false);
        this.creationVisible.set(false);
        this.succes('Lot créé');
        this.charger();
      },
      error: e => { this.creating.set(false); this.erreur(e?.error?.message ?? e?.error?.detail ?? 'Création impossible'); },
    });
  }

  private succes(detail: string) { this.toast.add({ severity: 'success', summary: 'Succès', detail, life: 3000 }); }
  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
