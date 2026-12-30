import { Component, inject } from "@angular/core";
import { FormBuilder, Validators } from "@angular/forms";
import { Router, ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AuthService } from "../../services/auth.service";
import { SessionService } from "../../core/session.service";
import {toast} from "../../core/toast";
import { PageState } from "../../core/page-state";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./login.component.html",
})
export class LoginComponent {
  state = new PageState();
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  private session = inject(SessionService);
  private route = inject(ActivatedRoute);
  show = false;
  expired = this.route.snapshot.queryParamMap.get("expired") === "1";
  registered = this.route.snapshot.queryParamMap.get("registered") === "1";
  form = this.fb.nonNullable.group({
    email: [
      "",
      [Validators.required, Validators.email, Validators.maxLength(255)],
    ],
    password: ["", [Validators.required, Validators.maxLength(72)]],
  });
  ngOnInit(){if(this.registered)toast("Registration complete. Sign in to complete verification.","success");if(this.expired)toast("Your session expired. Please sign in again.","warning");}
  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    await this.state.act(async () => {
      await this.auth.login(this.form.getRawValue());
      const navigated = await this.router.navigate([
        this.session.prefix(),
        this.session.approved() ? "dashboard" : "welcome",
      ]);
      if(navigated && !this.router.url.startsWith("/service-unavailable")) toast("Signed in.","success");
    }, "");
  }
}
