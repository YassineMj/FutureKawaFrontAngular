import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ChartModule } from 'primeng/chart';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

import { AlerteService } from '../../core/services/alerte.service';
import { PaysService } from '../../core/services/pays.service';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../core/auth/auth.service';
import { Alerte } from '../../core/models/alerte.models';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [DatePipe, ChartModule, TableModule, TagModule, ToastModule],
  providers: [MessageService],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.scss',
})
export class DashboardComponent implements OnInit {
  private alerteService = inject(AlerteService);
  private paysService = inject(PaysService);
  private userService = inject(UserService);
  private auth = inject(AuthService);
  private toast = inject(MessageService);

  readonly user = this.auth.user;
  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));
  readonly peutVoirUtilisateurs = computed(() => this.auth.hasRole('SUPER_ADMIN', 'ADMIN_PAYS'));

  readonly alertes = signal<Alerte[]>([]);
  readonly nbPays = signal(0);
  readonly nbUtilisateurs = signal<number | null>(null);
  readonly loading = signal(true);

  // KPIs
  readonly actives = computed(() => this.alertes().filter(a => a.statut === 'ACTIVE').length);
  readonly acquittees = computed(() => this.alertes().filter(a => a.statut === 'ACQUITTEE').length);
  readonly resolues = computed(() => this.alertes().filter(a => a.statut === 'RESOLUE').length);
  readonly total = computed(() => this.alertes().length);

  readonly dernieresAlertes = computed(() =>
    [...this.alertes()]
      .sort((a, b) => (b.declencheeAt ?? '').localeCompare(a.declencheeAt ?? ''))
      .slice(0, 5));

  // Graphique 1 : répartition par statut (donut)
  readonly statutChart = computed(() => ({
    labels: ['Actives', 'Acquittées', 'Résolues'],
    datasets: [{
      data: [this.actives(), this.acquittees(), this.resolues()],
      backgroundColor: ['#e0533d', '#d97706', '#16a34a'],
      borderWidth: 0,
    }],
  }));

  readonly donutOptions: any = {
    responsive: true, maintainAspectRatio: false, cutout: '62%',
    plugins: { legend: { position: 'bottom' } },
  };

  // Graphique 2 : alertes par pays (super admin) ou par type (sinon)
  readonly secondChart = computed(() => {
    const groupes = this.isSuperAdmin()
      ? this.grouper(this.alertes(), a => a.pays)
      : this.grouper(this.alertes(), a => a.type);
    return {
      labels: Object.keys(groupes),
      datasets: [{
        label: 'Alertes',
        data: Object.values(groupes),
        backgroundColor: '#8A9A5B',
        borderRadius: 6,
      }],
    };
  });

  readonly barOptions: any = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
  };

  readonly secondChartTitre = computed(() =>
    this.isSuperAdmin() ? 'Alertes par pays' : 'Alertes par type');

  ngOnInit(): void {
    this.paysService.lister().subscribe({
      next: list => {
        const dispo = list.filter(p => p.disponible);
        const codes = this.isSuperAdmin()
          ? dispo.map(p => p.code)
          : [this.auth.user()?.pays ?? ''].filter(Boolean);
        this.nbPays.set(codes.length);
        this.chargerAlertes(codes);
      },
      error: () => { this.loading.set(false); this.erreur('Impossible de charger les pays'); },
    });

    if (this.peutVoirUtilisateurs()) {
      this.userService.lister().pipe(catchError(() => of([]))).subscribe(u => this.nbUtilisateurs.set(u.length));
    }
  }

  private chargerAlertes(codes: string[]): void {
    if (codes.length === 0) { this.loading.set(false); return; }
    forkJoin(codes.map(c => this.alerteService.lister(c).pipe(catchError(() => of([] as Alerte[])))))
      .subscribe({
        next: res => { this.alertes.set(res.flat()); this.loading.set(false); },
        error: () => { this.loading.set(false); this.erreur('Impossible de charger les alertes'); },
      });
  }

  private grouper(arr: Alerte[], cle: (a: Alerte) => string): Record<string, number> {
    return arr.reduce((acc, a) => {
      const k = cle(a) || '—';
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }

  severite(statut: string): 'danger' | 'warn' | 'success' | 'info' {
    switch (statut) {
      case 'ACTIVE': return 'danger';
      case 'ACQUITTEE': return 'warn';
      case 'RESOLUE': return 'success';
      default: return 'info';
    }
  }

  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
