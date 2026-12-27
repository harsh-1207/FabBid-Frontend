import { Injectable, signal } from "@angular/core";
import { CompanySummary, LoginResponse, Role } from "../models/identity";
interface StoredSession {
  token: string;
  company: CompanySummary;
  expiresAt: number;
}
@Injectable({ providedIn: "root" })
export class SessionService {
  private readonly key = "fabbid-session";
  private read(): StoredSession | null {
    try {
      const data = JSON.parse(
        sessionStorage.getItem(this.key) || "null",
      ) as StoredSession | null;
      return data?.token && data.company && data.expiresAt > Date.now()
        ? data
        : null;
    } catch {
      return null;
    }
  }
  private state = signal<StoredSession | null>(this.read());
  company = () => this.state()?.company || null;
  token = () =>
    this.state() && this.state()!.expiresAt > Date.now()
      ? this.state()!.token
      : null;
  role = () => this.company()?.companyRole as Role | undefined;
  prefix = () => "/" + (this.role() || "BUYER").toLowerCase();
  approved = () =>
    this.role() === "ADMIN" ||
    this.company()?.verificationStatus === "APPROVED";
  login(response: LoginResponse) {
    this.save({
      token: response.accessToken,
      company: response.company,
      expiresAt: Date.now() + response.expiresIn * 1000,
    });
  }
  update(company: CompanySummary) {
    const current = this.state();
    if (current) this.save({ ...current, company });
  }
  clear() {
    this.state.set(null);
    sessionStorage.removeItem(this.key);
  }
  private save(value: StoredSession) {
    this.state.set(value);
    sessionStorage.setItem(this.key, JSON.stringify(value));
  }
}
