import { Directive, effect, inject, input, TemplateRef, ViewContainerRef } from '@angular/core';
import { AuthService } from './auth.service';
import { Role } from '../models/auth.models';

// Directive structurelle : affiche l'élément seulement si l'utilisateur a un
// des rôles. Usage :  <button *hasRole="['SUPER_ADMIN']"> ... </button>
@Directive({ selector: '[hasRole]', standalone: true })
export class HasRoleDirective {
  private tpl = inject(TemplateRef<unknown>);
  private vcr = inject(ViewContainerRef);
  private auth = inject(AuthService);

  readonly hasRole = input.required<Role[]>();

  constructor() {
    effect(() => {
      this.vcr.clear();
      if (this.auth.hasRole(...this.hasRole())) {
        this.vcr.createEmbeddedView(this.tpl);
      }
    });
  }
}
