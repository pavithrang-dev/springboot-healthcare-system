import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-forbidden',
  imports: [RouterLink],
  template: `
    <section class="card center">
      <h1>Access denied</h1>
      <p class="muted">Your role ({{ auth.user()?.role }}) is not permitted to view this page.</p>
      <a class="btn btn-primary" [routerLink]="auth.homeRoute()">Go to my home page</a>
    </section>
  `,
  styles: `.center { text-align: center; max-width: 480px; margin: 3rem auto; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Forbidden {
  protected readonly auth = inject(AuthService);
}
