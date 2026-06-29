import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { ReferentielService } from '../../core/services/referentiel.service';
import { PaysService } from '../../core/services/pays.service';
import { AuthService } from '../../core/auth/auth.service';
import { Capteur, Entrepot, Exploitation } from '../../core/models/referentiel.models';

@Component({
  selector: 'app-referentiel',
  standalone: true,
  imports: [FormsModule, SelectModule, ButtonModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './referentiel.html',
  styleUrl: './referentiel.scss',
})
export class ReferentielComponent implements OnInit {
  private ref = inject(ReferentielService);
  private paysService = inject(PaysService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);

  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  // Sélecteur de pays
  readonly paysOptions = signal<{ label: string; value: string }[]>([]);
  readonly selectedPays = signal<string>('');

  // Colonnes de la cascade
  readonly exploitations = signal<Exploitation[]>([]);
  readonly entrepots = signal<Entrepot[]>([]);
  readonly capteurs = signal<Capteur[]>([]);

  readonly selectedExploitation = signal<Exploitation | null>(null);
  readonly selectedEntrepot = signal<Entrepot | null>(null);

  // États de chargement par colonne
  readonly loadingExp = signal(false);
  readonly loadingEnt = signal(false);
  readonly loadingCap = signal(false);

  ngOnInit(): void {
    this.chargerPays();
  }

  chargerPays(): void {
    if (this.isSuperAdmin()) {
      this.paysService.lister().subscribe({
        next: list => {
          const dispo = list.filter(p => p.disponible).map(p => p.code);
          this.paysOptions.set(dispo.map(c => ({ label: c, value: c })));
          if (dispo.length) { this.selectedPays.set(dispo[0]); this.chargerExploitations(); }
        },
        error: () => this.erreur('Impossible de charger la liste des pays'),
      });
    } else {
      const monPays = this.auth.user()?.pays ?? '';
      this.paysOptions.set([{ label: monPays, value: monPays }]);
      this.selectedPays.set(monPays);
      this.chargerExploitations();
    }
  }

  changerPays(code: string): void {
    this.selectedPays.set(code);
    this.reinitialiser();
    this.chargerExploitations();
  }

  private reinitialiser(): void {
    this.exploitations.set([]);
    this.entrepots.set([]);
    this.capteurs.set([]);
    this.selectedExploitation.set(null);
    this.selectedEntrepot.set(null);
  }

  // ---------- Colonne 1 : exploitations ----------
  chargerExploitations(): void {
    const code = this.selectedPays();
    if (!code) return;
    this.loadingExp.set(true);
    this.ref.exploitations(code).subscribe({
      next: list => { this.exploitations.set(list); this.loadingExp.set(false); },
      error: () => { this.loadingExp.set(false); this.erreur('Chargement des exploitations impossible'); },
    });
  }

  // ---------- Colonne 2 : entrepôts ----------
  choisirExploitation(e: Exploitation): void {
    this.selectedExploitation.set(e);
    this.selectedEntrepot.set(null);
    this.entrepots.set([]);
    this.capteurs.set([]);
    this.loadingEnt.set(true);
    this.ref.entrepots(this.selectedPays(), e.id).subscribe({
      next: list => { this.entrepots.set(list); this.loadingEnt.set(false); },
      error: () => { this.loadingEnt.set(false); this.erreur('Chargement des entrepôts impossible'); },
    });
  }

  // ---------- Colonne 3 : capteurs ----------
  choisirEntrepot(e: Entrepot): void {
    this.selectedEntrepot.set(e);
    this.capteurs.set([]);
    this.loadingCap.set(true);
    this.ref.capteurs(this.selectedPays(), e.id).subscribe({
      next: list => { this.capteurs.set(list); this.loadingCap.set(false); },
      error: () => { this.loadingCap.set(false); this.erreur('Chargement des capteurs impossible'); },
    });
  }

  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
