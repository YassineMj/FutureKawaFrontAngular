import { Component, computed, inject, signal } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonModule } from 'primeng/button';

import { AuthService } from '../../core/auth/auth.service';
import { Role } from '../../core/models/auth.models';

interface MenuItem {
  label: string;
  icon: string;
  route: string;
  roles?: Role[];   // absent = visible par tout utilisateur connecté
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, ButtonModule],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
})
export class MainLayoutComponent {
  private auth = inject(AuthService);
  readonly user = this.auth.user;

  readonly collapsed = signal(false);     // sidebar repliée (desktop)
  readonly mobileOpen = signal(false);    // sidebar ouverte (mobile)

  private readonly allItems: MenuItem[] = [
    { label: 'Tableau de bord', icon: 'pi pi-home',       route: '/tableau-de-bord' },
    { label: 'Utilisateurs',    icon: 'pi pi-users',      route: '/utilisateurs', roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
    { label: 'Pays',            icon: 'pi pi-globe',      route: '/pays',         roles: ['SUPER_ADMIN'] },
    { label: 'Référentiel',     icon: 'pi pi-sitemap',    route: '/referentiel' },
    { label: 'Mesures',         icon: 'pi pi-chart-line', route: '/mesures' },
    { label: 'Alertes',         icon: 'pi pi-bell',       route: '/alertes' },
    { label: 'Audit',           icon: 'pi pi-history',    route: '/audit',        roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
    { label: 'Simulation',      icon: 'pi pi-sliders-h',  route: '/simulation',   roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
    { label: 'Profil',          icon: 'pi pi-user',       route: '/profil' },
    { label: 'Lots',            icon: 'pi pi-inbox',      route: '/lots' },
  ];

  // Menu filtré selon le rôle de l'utilisateur (réactif via signal).
  readonly menu = computed(() =>
    this.allItems.filter(i => !i.roles || this.auth.hasRole(...i.roles))
  );

  toggle(): void { this.collapsed.update(v => !v); }
  toggleMobile(): void { this.mobileOpen.update(v => !v); }
  deconnexion(): void { this.auth.logout(); }
}
