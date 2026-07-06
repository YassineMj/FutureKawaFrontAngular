import { Routes } from '@angular/router';
import { authGuard } from './core/auth/auth.guard';
import { roleGuard } from './core/auth/role.guard';
import { LoginComponent } from './features/auth/login/login';
import { MainLayoutComponent } from './layouts/main-layout/main-layout';

// Raccourci pour les écrans pas encore développés
const placeholder = () =>
  import('./shared/placeholder/placeholder').then(m => m.PlaceholderComponent);

export const routes: Routes = [
  { path: 'connexion', component: LoginComponent },
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },

      {
        path: 'tableau-de-bord',
        loadComponent: () =>
          import('./features/dashboard/dashboard').then(m => m.DashboardComponent),
      },

      //Vrai écran utilisateurs
      {
        path: 'utilisateurs',
        canActivate: [roleGuard],
        data: { roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
        loadComponent: () =>
          import('./features/users/users').then(m => m.UsersComponent),
      },

      // Écrans à venir (placeholder pour l'instant)
      { path: 'pays',          canActivate: [roleGuard], data: { roles: ['SUPER_ADMIN'] }, loadComponent: placeholder },
      
      //Vrai écran referentiel
      {
        path: 'referentiel',
        loadComponent: () =>
          import('./features/referentiel/referentiel').then(m => m.ReferentielComponent),
      },

      //Vrai écran mesures
      {
        path: 'mesures',
        loadComponent: () => import('./features/mesures/mesures').then(m => m.MesuresComponent),
      },

      //Vrai écran alertes
      {
        path: 'alertes',
        loadComponent: () => import('./features/alertes/alertes').then(m => m.AlertesComponent),
      },
      
      
      {
        path: 'simulation',
        canActivate: [roleGuard],
        data: { roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
        loadComponent: () => import('./features/simulation/simulation').then(m => m.SimulationComponent),
      },

      {
        path: 'lots',
        loadComponent: () => import('./features/lots/lots').then(m => m.LotsComponent),
      },

      {
        path: 'journal-audit',   // au lieu de 'audit'
        canActivate: [roleGuard],
        data: { roles: ['SUPER_ADMIN', 'ADMIN_PAYS'] },
        loadComponent: () => import('./features/audit/audit').then(m => m.AuditComponent),
      },
      {
        path: 'profil',
        loadComponent: () => import('./features/profil/profil').then(m => m.ProfilComponent),
      },    ],
  },
  { path: '**', redirectTo: '' },
];