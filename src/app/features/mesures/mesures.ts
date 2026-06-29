import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { ChartModule } from 'primeng/chart';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { MesureService } from '../../core/services/mesure.service';
import { ReferentielService } from '../../core/services/referentiel.service';
import { PaysService } from '../../core/services/pays.service';
import { AuthService } from '../../core/auth/auth.service';
import { Mesure } from '../../core/models/mesure.models';

@Component({
  selector: 'app-mesures',
  standalone: true,
  imports: [FormsModule, DatePipe, ChartModule, SelectModule, TableModule, TagModule, ButtonModule, ToastModule],
  providers: [MessageService],
  templateUrl: './mesures.html',
  styleUrl: './mesures.scss',
})
export class MesuresComponent implements OnInit, OnDestroy {
  private mesureService = inject(MesureService);
  private ref = inject(ReferentielService);
  private paysService = inject(PaysService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);

  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  // Sélecteurs en cascade
  readonly paysOptions = signal<{ label: string; value: string }[]>([]);
  readonly selectedPays = signal<string>('');
  readonly expOptions = signal<{ label: string; value: number }[]>([]);
  readonly selectedExp = signal<number | null>(null);
  readonly entOptions = signal<{ label: string; value: number }[]>([]);
  readonly selectedEnt = signal<number | null>(null);

  readonly mesures = signal<Mesure[]>([]);
  readonly loading = signal(false);

  // --- Temps réel (rafraîchissement automatique) ---
  readonly tempsReel = signal(false);
  readonly derniereMaj = signal<Date | null>(null);
  private readonly INTERVALLE_MS = 1000;
  private pollHandle: ReturnType<typeof setInterval> | null = null;

  readonly derniere = computed(() => {
    const m = this.mesures();
    return m.length ? m[m.length - 1] : null;
  });

  readonly mesuresRecentes = computed(() => [...this.mesures()].reverse());

  readonly chartData = computed(() => {
    const m = this.mesures();
    return {
      labels: m.map(x => this.formatLabel(x.mesureAt)),
      datasets: [
        {
          label: 'Température (°C)', data: m.map(x => x.temperature),
          borderColor: '#c0682f', backgroundColor: 'rgba(192,104,47,.10)',
          yAxisID: 'yTemp', tension: .3, pointRadius: 0, borderWidth: 2, fill: true,
        },
        {
          label: 'Humidité (%)', data: m.map(x => x.humidite),
          borderColor: '#1E3A2B', backgroundColor: 'rgba(30,58,43,.08)',
          yAxisID: 'yHum', tension: .3, pointRadius: 0, borderWidth: 2, fill: true,
        },
      ],
    };
  });

  readonly chartOptions: any = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 0 },               // mise à jour instantanée (pas de clignotement)
    interaction: { mode: 'index', intersect: false },
    plugins: { legend: { position: 'top' } },
    scales: {
      x: { ticks: { maxTicksLimit: 12, autoSkip: true } },
      yTemp: { type: 'linear', position: 'left', title: { display: true, text: '°C' } },
      yHum: {
        type: 'linear', position: 'right', title: { display: true, text: '%' },
        grid: { drawOnChartArea: false },
      },
    },
  };

  ngOnInit(): void { this.chargerPays(); }
  ngOnDestroy(): void { this.arreterPolling(); }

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
    this.arreterPolling(); this.tempsReel.set(false);
    this.selectedPays.set(code);
    this.resetDepuisExploitation();
    this.chargerExploitations();
  }

  chargerExploitations(): void {
    const code = this.selectedPays();
    if (!code) return;
    this.ref.exploitations(code).subscribe({
      next: list => this.expOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des exploitations impossible'),
    });
  }

  changerExploitation(id: number): void {
    this.arreterPolling(); this.tempsReel.set(false);
    this.selectedExp.set(id);
    this.selectedEnt.set(null);
    this.entOptions.set([]);
    this.mesures.set([]);
    this.ref.entrepots(this.selectedPays(), id).subscribe({
      next: list => this.entOptions.set(list.map(e => ({ label: e.nom, value: e.id }))),
      error: () => this.erreur('Chargement des entrepôts impossible'),
    });
  }

  changerEntrepot(id: number): void {
    this.selectedEnt.set(id);
    this.chargerMesures();
    if (this.tempsReel()) this.demarrerPolling();   // on garde le mode actif d'un entrepôt à l'autre
  }

  chargerMesures(silencieux = false): void {
    const code = this.selectedPays();
    const ent = this.selectedEnt();
    if (!code || ent == null) return;
    if (!silencieux) this.loading.set(true);
    this.mesureService.lister(code, ent).subscribe({
      next: list => {
        this.mesures.set(list);
        this.derniereMaj.set(new Date());
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        if (!silencieux) this.erreur('Chargement des mesures impossible');
      },
    });
  }

  // --- Temps réel ---
  basculerTempsReel(): void {
    const actif = !this.tempsReel();
    this.tempsReel.set(actif);
    if (actif) { this.demarrerPolling(); this.chargerMesures(true); }
    else { this.arreterPolling(); }
  }

  private demarrerPolling(): void {
    this.arreterPolling();
    if (this.selectedEnt() == null) return;
    this.pollHandle = setInterval(() => this.chargerMesures(true), this.INTERVALLE_MS);
  }

  private arreterPolling(): void {
    if (this.pollHandle) { clearInterval(this.pollHandle); this.pollHandle = null; }
  }

  private resetDepuisExploitation(): void {
    this.selectedExp.set(null);
    this.selectedEnt.set(null);
    this.expOptions.set([]);
    this.entOptions.set([]);
    this.mesures.set([]);
  }

  private formatLabel(iso: string): string {
    const d = new Date(iso);
    return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })
      + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }

  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
