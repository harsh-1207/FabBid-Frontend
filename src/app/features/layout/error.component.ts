import { Component, inject } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { SessionService } from "../../core/session.service";
@Component({
  standalone: true,
  imports: [RouterLink],
  template: `<main class="center-page">
    <section class="card">
      <h1>{{ title }}</h1>
      <p class="muted">{{ message }}</p>
      <a
        class="button primary"
        [routerLink]="
          session.token() ? session.prefix() + '/dashboard' : '/login'
        "
        >Return to workspace</a
      >
    </section>
  </main>`,
})
export class ErrorComponent {
  session = inject(SessionService);
  private route = inject(ActivatedRoute);
  title = this.route.snapshot.data["title"] || "Page not found";
  message =
    this.route.snapshot.data["message"] ||
    "This page does not exist or is no longer available.";
}
