import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import { SessionService } from "../core/session.service";
import {
  CompanySummary,
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegistrationResponse,
} from "../models/identity";
@Injectable({ providedIn: "root" })
export class AuthService {
  private api = inject(ApiService);
  private session = inject(SessionService);
  async login(body: LoginRequest) {
    const response = await this.api.post<LoginResponse>("/auth/login", body);
    this.session.login(response);
    return response;
  }
  register(body: RegisterRequest) {
    return this.api.post<RegistrationResponse>("/auth/register", body);
  }
  async refresh() {
    const company = await this.api.get<CompanySummary>("/auth/me");
    this.session.update(company);
    return company;
  }
  async logout() {
    try {
      await this.api.post("/auth/logout");
    } finally {
      await this.session.revoke();
    }
  }
}
