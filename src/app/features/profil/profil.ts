import { Component, computed, inject } from '@angular/core';
import { TagModule } from 'primeng/tag';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-profil',
  standalone: true,
  imports: [TagModule],
  templateUrl: './profil.html',
  styleUrl: './profil.scss',
})
export class ProfilComponent {
  private auth = inject(AuthService);
  readonly user = this.auth.user;

  private readonly roleLabels: Record<string, string> = {
    SUPER_ADMIN: 'Super administrateur',
    ADMIN_PAYS: 'Administrateur pays',
    OPERATEUR: 'Opérateur',
    LECTEUR: 'Lecteur',
  };

  readonly initiales = computed(() => {
    const email = this.user()?.email ?? '';
    return email.slice(0, 2).toUpperCase();
  });

  libelleRole(code: string): string {
    return this.roleLabels[code] ?? code;
  }
}
