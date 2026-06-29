import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { DatePipe } from '@angular/common';

import { TableModule } from 'primeng/table';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { SelectModule } from 'primeng/select';
import { TagModule } from 'primeng/tag';
import { ToastModule } from 'primeng/toast';
import { TooltipModule } from 'primeng/tooltip';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import { UserService } from '../../core/services/user.service';
import { PaysService } from '../../core/services/pays.service';
import { AuthService } from '../../core/auth/auth.service';
import { ROLES, Utilisateur } from '../../core/models/user.models';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [
    ReactiveFormsModule, FormsModule, DatePipe,
    TableModule, ButtonModule, DialogModule, InputTextModule, PasswordModule,
    SelectModule, TagModule, ToastModule, TooltipModule, ConfirmDialogModule,
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './users.html',
  styleUrl: './users.scss',
})
export class UsersComponent implements OnInit {
  private userService = inject(UserService);
  private paysService = inject(PaysService);
  private auth = inject(AuthService);
  private fb = inject(FormBuilder);
  private toast = inject(MessageService);
  private confirm = inject(ConfirmationService);
  private destroyRef = inject(DestroyRef);

  readonly users = signal<Utilisateur[]>([]);
  readonly loading = signal(false);

  readonly currentEmail = computed(() => this.auth.user()?.email ?? '');
  readonly isSuperAdmin = computed(() => this.auth.hasRole('SUPER_ADMIN'));

  readonly paysOptions = signal<{ label: string; value: string }[]>([]);

  // Les options de rôle : un admin pays ne peut pas créer/attribuer SUPER_ADMIN.
  readonly roleOptions = computed(() => {
    const all = ROLES.map(r => ({ label: r, value: r as string }));
    return this.isSuperAdmin() ? all : all.filter(o => o.value !== 'SUPER_ADMIN');
  });

  // --- Dialogue de création ---
  readonly creationVisible = signal(false);
  readonly creating = signal(false);
  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    prenom: ['', Validators.required],
    nom: ['', Validators.required],
    motDePasse: ['', [Validators.required, Validators.minLength(8)]],
    role: ['LECTEUR', Validators.required],
    pays: [null as string | null],
  });

  // --- Dialogue de changement de rôle ---
  readonly roleDialogVisible = signal(false);
  readonly roleCible = signal<Utilisateur | null>(null);
  readonly nouveauRole = signal<string>('LECTEUR');

  ngOnInit(): void {
    this.charger();
    this.chargerPays();

    // Si le rôle = SUPER_ADMIN, le pays n'a pas de sens -> on le neutralise.
    this.form.controls.role.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(role => {
        const pays = this.form.controls.pays;
        if (role === 'SUPER_ADMIN') { pays.setValue(null); pays.disable(); }
        else if (this.isSuperAdmin()) { pays.enable(); }
      });
  }

  charger(): void {
    this.loading.set(true);
    this.userService.lister().subscribe({
      next: u => { this.users.set(u); this.loading.set(false); },
      error: () => { this.loading.set(false); this.erreur('Impossible de charger les utilisateurs'); },
    });
  }

  chargerPays(): void {
    this.paysService.lister().subscribe({
      next: list => this.paysOptions.set(list.map(p => ({ label: p.code, value: p.code }))),
      error: () => {},
    });
  }

  // ---------- Création ----------
  ouvrirCreation(): void {
    this.form.reset({ email: '', prenom: '', nom: '', motDePasse: '', role: 'LECTEUR', pays: null });
    if (!this.isSuperAdmin()) {
      // Admin pays : pays figé à son propre pays.
      this.form.controls.pays.setValue(this.auth.user()?.pays ?? null);
      this.form.controls.pays.disable();
    } else {
      this.form.controls.pays.enable();
    }
    this.creationVisible.set(true);
  }

  soumettreCreation(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();   // getRawValue : inclut les champs désactivés (pays)

    if (v.role !== 'SUPER_ADMIN' && !v.pays) {
      this.erreur('Un pays est obligatoire pour ce rôle.');
      return;
    }

    this.creating.set(true);
    this.userService.creer({
      email: v.email, motDePasse: v.motDePasse, nom: v.nom, prenom: v.prenom,
      role: v.role, pays: v.role === 'SUPER_ADMIN' ? null : v.pays,
    }).subscribe({
      next: () => {
        this.creating.set(false);
        this.creationVisible.set(false);
        this.succes('Utilisateur créé');
        this.charger();
      },
      error: e => { this.creating.set(false); this.erreur(e?.error?.message ?? 'Création impossible'); },
    });
  }

  // ---------- Activation ----------
  basculerActivation(u: Utilisateur): void {
    const obs = u.actif ? this.userService.desactiver(u.id) : this.userService.activer(u.id);
    obs.subscribe({
      next: () => { this.succes(u.actif ? 'Utilisateur désactivé' : 'Utilisateur activé'); this.charger(); },
      error: e => this.erreur(e?.error?.message ?? 'Action impossible'),
    });
  }

  // ---------- Changement de rôle ----------
  ouvrirRole(u: Utilisateur): void {
    this.roleCible.set(u);
    this.nouveauRole.set(u.roles[0] ?? 'LECTEUR');
    this.roleDialogVisible.set(true);
  }

  confirmerRole(): void {
    const u = this.roleCible();
    if (!u) return;
    this.userService.changerRole(u.id, this.nouveauRole()).subscribe({
      next: () => { this.roleDialogVisible.set(false); this.succes('Rôle modifié'); this.charger(); },
      error: e => this.erreur(e?.error?.message ?? 'Changement impossible'),
    });
  }

  // ---------- Suppression ----------
  confirmerSuppression(u: Utilisateur): void {
    this.confirm.confirm({
      header: "Supprimer l'utilisateur",
      message: `Supprimer définitivement ${u.email} ? Cette action est irréversible.`,
      icon: 'pi pi-exclamation-triangle',
      acceptLabel: 'Supprimer',
      rejectLabel: 'Annuler',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.userService.supprimer(u.id).subscribe({
          next: () => { this.succes('Utilisateur supprimé'); this.charger(); },
          error: e => this.erreur(e?.error?.message ?? 'Suppression impossible'),
        });
      },
    });
  }

  // ---------- Garde-fous UI (le back-end reste le garant) ----------
  estMoi(u: Utilisateur): boolean { return u.email.toLowerCase() === this.currentEmail().toLowerCase(); }
  estSimulateur(u: Utilisateur): boolean { return u.email.toLowerCase() === 'simulateur@futurekawa.example'; }

  // ---------- Toasts ----------
  private succes(detail: string) { this.toast.add({ severity: 'success', summary: 'Succès', detail, life: 3000 }); }
  private erreur(detail: string) { this.toast.add({ severity: 'error', summary: 'Erreur', detail, life: 4000 }); }
}
