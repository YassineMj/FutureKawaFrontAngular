import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { InputNumberModule } from 'primeng/inputnumber';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { SimulationService } from '../../core/services/simulation.service';
import { ReferentielService } from '../../core/services/referentiel.service';
import { PaysService } from '../../core/services/pays.service';
import { AuthService } from '../../core/auth/auth.service';
import { EtatSimulation } from '../../core/models/simulation.models';

@Component({
  selector: 'app-simulation',
  standalone: true,
  imports: [FormsModule, SelectModule, ButtonModule, InputTextModule, InputNumberModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './simulation.html',
  styleUrl: './simulation.scss',
})
export class SimulationComponent implements OnInit, OnDestroy {
  private sim = inject(SimulationService);
  private ref = inject(ReferentielService);
  private paysService = inject(PaysService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);

  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  // ----- Cascade cible (pays -> exploitation -> entrepôt -> capteur) -----
  readonly paysOptions = signal<{ label: string; value: string }[]>([]);
  readonly selectedPays = signal<string>('');
  readonly expOptions = signal<{ label: string; value: number }[]>([]);
  readonly selectedExp = signal<number | null>(null);
  readonly entOptions = signal<{ label: string; value: number }[]>([]);
  readonly selectedEnt = signal<number | null>(null);
  readonly capOptions = signal<{ label: string; value: string }[]>([]);
  readonly selectedCapteur = signal<string | null>(null);

  // ----- Capteur physique -----
  readonly deviceId = signal('capteur-01');
  readonly freqCapteur = signal(30);
  readonly capteurActif = signal(false);

  readonly topicMesures = computed(() => {
    const c = this.selectedPays(); const e = this.selectedEnt();
    return c && e != null ? `futurekawa/${c.toLowerCase()}/${e}/mesures` : '—';
  });
  readonly topicConfig = computed(() => `futurekawa/config/${this.deviceId() || 'capteur-01'}`);
  readonly topicCmd = computed(() => `futurekawa/commande/${this.deviceId() || 'capteur-01'}`);

  // ----- Simulation -----
  readonly mode = signal<'normal' | 'anomalie'>('normal');
  readonly freqSim = signal(5);
  readonly currentSimId = signal<string | null>(null);
  readonly etats = signal<EtatSimulation[]>([]);
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  readonly simCourante = computed(() =>
    this.etats().find(e => e.capteurId === this.currentSimId()) ?? null);

  ngOnInit(): void { this.chargerPays(); }
  ngOnDestroy(): void { this.arreterPolling(); }

  // ---------- Cascade ----------
  chargerPays(): void {
    if (this.isSuperAdmin()) {
      this.paysService.lister().subscribe({
        next: list => {
          const dispo = list.filter(p => p.disponible).map(p => p.code);
          this.paysOptions.set(dispo.map(c => ({ label: c, value: c })));
          if (dispo.length) { this.selectedPays.set(dispo[0]); this.chargerExploitations(); }
        },
        error: () => this.erreur('Impossible de charger les pays'),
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
    this.selectedExp.set(null); this.selectedEnt.set(null); this.selectedCapteur.set(null);
    this.expOptions.set([]); this.entOptions.set([]); this.capOptions.set([]);
    this.chargerExploitations();
  }

  chargerExploitations(): void {
    const code = this.selectedPays(); if (!code) return;
    this.ref.exploitations(code).subscribe({
      next: list => this.expOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des exploitations impossible'),
    });
  }

  changerExploitation(id: number): void {
    this.selectedExp.set(id);
    this.selectedEnt.set(null); this.selectedCapteur.set(null);
    this.entOptions.set([]); this.capOptions.set([]);
    this.ref.entrepots(this.selectedPays(), id).subscribe({
      next: list => this.entOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des entrepôts impossible'),
    });
  }

  changerEntrepot(id: number): void {
    this.selectedEnt.set(id);
    this.selectedCapteur.set(null);
    this.capOptions.set([]);
    this.ref.capteurs(this.selectedPays(), id).subscribe({
      next: list => this.capOptions.set(list.map(c => ({ label: c.identifiantMqtt, value: c.identifiantMqtt }))),
      error: () => this.erreur('Chargement des capteurs impossible'),
    });
  }

  private labelOf(opts: { label: string; value: any }[], val: any): string {
    return opts.find(o => o.value === val)?.label ?? '';
  }

  // ---------- Capteur physique ----------
  demarrerCapteur(): void {
    const pays = this.selectedPays();
    const ent = this.selectedEnt();
    const device = this.deviceId().trim();
    if (!device || !pays || ent == null) {
      this.erreur("Renseignez l'identifiant, le pays et l'entrepôt.");
      return;
    }
    this.sim.demarrerCapteur({
      deviceId: device, pays, entrepotId: ent,
      capteurId: this.selectedCapteur() || null,
      frequence: this.freqCapteur(),
      paysNom: pays,
      exploitationNom: this.labelOf(this.expOptions(), this.selectedExp()),
      entrepotNom: this.labelOf(this.entOptions(), this.selectedEnt()),
      capteurNom: this.selectedCapteur() || '',
    }).subscribe({
      next: () => { this.capteurActif.set(true); this.succes('Capteur démarré — publication active'); },
      error: e => this.erreur(e?.error?.detail ?? 'Démarrage impossible'),
    });
  }

  arreterCapteur(): void {
    const device = this.deviceId().trim() || 'capteur-01';
    this.sim.arreterCapteur(device).subscribe({
      next: () => { this.capteurActif.set(false); this.succes("Ordre d'arrêt envoyé"); },
      error: e => this.erreur(e?.error?.detail ?? 'Arrêt impossible'),
    });
  }

  effacerConfig(): void {
    const device = this.deviceId().trim() || 'capteur-01';
    this.sim.effacerConfig(device).subscribe({
      next: () => this.succes('Config retenue effacée'),
      error: e => this.erreur(e?.error?.detail ?? 'Effacement impossible'),
    });
  }

  // ---------- Simulation ----------
  demarrerSimulation(): void {
    const pays = this.selectedPays();
    const ent = this.selectedEnt();
    const capteur = this.selectedCapteur();
    if (!pays || ent == null || !capteur) {
      this.erreur('Sélectionnez pays, entrepôt et capteur.');
      return;
    }
    this.sim.demarrerSimulation({
      pays, entrepotId: ent, capteurId: capteur, mode: this.mode(), frequence: this.freqSim(),
    }).subscribe({
      next: () => { this.currentSimId.set(capteur); this.demarrerPolling(); this.succes('Simulation démarrée'); },
      error: e => this.erreur(e?.error?.detail ?? 'Démarrage impossible'),
    });
  }

  arreterSimulation(): void {
    const id = this.currentSimId();
    if (!id) return;
    this.sim.arreterSimulation(id).subscribe({
      next: () => this.succes('Simulation arrêtée'),
      error: e => this.erreur(e?.error?.detail ?? 'Arrêt impossible'),
    });
  }

  private demarrerPolling(): void {
    this.arreterPolling();
    this.rafraichirEtat();
    this.pollHandle = setInterval(() => this.rafraichirEtat(), 1500);
  }
  private arreterPolling(): void {
    if (this.pollHandle) { clearInterval(this.pollHandle); this.pollHandle = null; }
  }
  private rafraichirEtat(): void {
    this.sim.etat().subscribe({ next: list => this.etats.set(list), error: () => {} });
  }

  private succes(detail: string) { this.toast.add({ severity: 'success', summary: 'OK', detail, life: 3000 }); }
  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
