import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';

// Écran temporaire "en construction" pour les routes pas encore développées,
// afin que tous les liens du menu fonctionnent dès maintenant.
@Component({
  selector: 'app-placeholder',
  standalone: true,
  templateUrl: './placeholder.html',
})
export class PlaceholderComponent {
  private router = inject(Router);
  readonly url = this.router.url;
}
