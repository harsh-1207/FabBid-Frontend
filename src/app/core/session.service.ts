import { HttpBackend,HttpClient } from "@angular/common/http";
import {firstValueFrom} from "rxjs";
import {environment} from "../../environments/environment";
import { Injectable, signal,inject } from "@angular/core";
import { CompanySummary, LoginResponse, Role } from "../models/identity";
// A fresh login remains usable for the entire one-hour review, with a buffer.
const IDLE_TIMEOUT_MS = 75 * 60 * 1000;
interface StoredSession {
  token: string;
  company: CompanySummary;
  expiresAt: number;
  refreshToken?:string;
  lastActivity?:number;
}
@Injectable({ providedIn: "root" })
export class SessionService {
  private readonly key = "fabbid-session";
  private read(): StoredSession | null {
    try {
      const data = JSON.parse(
        sessionStorage.getItem(this.key) || "null",
      ) as StoredSession | null;
      return data?.token && data.company && (data.expiresAt > Date.now() || !!data.refreshToken) && (data.lastActivity||0)+IDLE_TIMEOUT_MS>Date.now()
        ? data
        : null;
    } catch {
      return null;
    }
  }
  private state = signal<StoredSession | null>(this.read());
  private raw = new HttpClient(inject(HttpBackend));
  private renewing?:Promise<void>;
  private lastActivity=Date.now();
  constructor(){this.lastActivity=this.state()?.lastActivity||Date.now();for(const event of ['pointerdown','keydown','touchstart','scroll'])document.addEventListener(event,e=>{if(e.isTrusted)this.activity();},{passive:true});}
  activity(){if(this.state()&&!this.idle()){this.lastActivity=Date.now();const s=this.state()!;if(!s.lastActivity||this.lastActivity-s.lastActivity>5000)this.save({...s,lastActivity:this.lastActivity});}}
  idle(){return !!this.state()&&Date.now()-this.lastActivity>=IDLE_TIMEOUT_MS;}
  hasSession(){return !!this.state();}
  async ensureAccess(){const s=this.state();if(!s)return;if(this.idle()){await this.revoke();throw Error('Session expired');}if(s.expiresAt-Date.now()>120000)return;if(!s.refreshToken){if(!this.token())throw Error('Session expired');return;}if(!this.renewing){this.renewing=(async()=>{const r=await firstValueFrom(this.raw.post<LoginResponse>(environment.apiUrl+'/auth/refresh',{refreshToken:s.refreshToken}));if(this.state()?.refreshToken===s.refreshToken)this.save({token:r.accessToken,refreshToken:r.refreshToken,company:r.company,expiresAt:Date.now()+r.expiresIn*1000,lastActivity:this.lastActivity});})().finally(()=>this.renewing=undefined);}await this.renewing;}
  async revoke(){const refreshToken=this.state()?.refreshToken;this.clear();if(refreshToken)try{await firstValueFrom(this.raw.post(environment.apiUrl+'/auth/revoke',{refreshToken}));}catch{}}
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
    this.lastActivity=Date.now();
    this.save({
      token: response.accessToken,
      refreshToken:response.refreshToken,lastActivity:this.lastActivity,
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
