import { Component, inject } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { Router } from "@angular/router";
import { INDUSTRIES, Industry } from "../../models/common";
import { SharedModule } from "../../shared/shared.module";
import { AuthService } from "../../services/auth.service";
import { clean, PageState } from "../../core/page-state";
import {validPassword,validGst,validRegistration} from "../../core/validation";
import { RegisterRequest } from "../../models/identity";
export function passwordBytes(
  control: AbstractControl,
): ValidationErrors | null {
  return typeof control.value === "string" &&
    new TextEncoder().encode(control.value).length > 72
    ? { passwordBytes: true }
    : null;
}
function matching(control: AbstractControl): ValidationErrors | null {
  return control.get("password")?.value ===
    control.get("confirmPassword")?.value
    ? null
    : { mismatch: true };
}
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./register.component.html",
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  state = new PageState();
  industries = INDUSTRIES;
  showPassword=false;
  form = this.fb.nonNullable.group(
    {
      companyName: ["", [Validators.required, Validators.maxLength(200)]],
      companyRole: ["BUYER" as "BUYER" | "SUPPLIER", Validators.required],
      industry: ["" as Industry | "", Validators.required],
      email: [
        "",
        [Validators.required, Validators.email, Validators.maxLength(255)],
      ],
      password: [
        "",
        [
          Validators.required,
          passwordBytes,
          (c: AbstractControl) => validPassword(c.value) ? null : {complexity: true},
        ],
      ],
      confirmPassword: ["", Validators.required],
      gstNumber: [
        "",
        [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(15),
          (c: AbstractControl) => validGst(c.value) ? null : {gst: true},
        ],
      ],
      registrationNumber: [
        "",
        [
          Validators.required,
          Validators.pattern(/\S/),
          Validators.maxLength(100),
          (c: AbstractControl) => validRegistration(c.value) ? null : {registration: true},
        ],
      ],
      website: ["", Validators.maxLength(500)],
      contactNumber: ["", Validators.maxLength(20)],
      addressLine1: ["", Validators.maxLength(255)],
      city: ["", Validators.maxLength(100)],
      stateName: ["", Validators.maxLength(100)],
      postalCode: ["", Validators.maxLength(20)],
      country: ["India", [Validators.required, Validators.maxLength(100)]],
    },
    { validators: matching },
  );
  invalid(name: keyof typeof this.form.controls) {
    const c = this.form.controls[name];
    return (c.touched || c.dirty) && c.invalid;
  }
  async submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    await this.state.act(async () => {
      const { confirmPassword, ...body } = this.form.getRawValue();
      await this.auth.register(clean(body) as RegisterRequest);
      await this.router.navigate(["/login"], {
        queryParams: { registered: 1 },
      });
    }, "");
  }
}
