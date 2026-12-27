import { Subject } from "rxjs";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import {
  Company,
  CompanyDocument,
  CompanyUpdate,
  Verification,
  Notification,
} from "../models/identity";
import {
  CompanyDocumentType,
  Content,
  History,
  Page,
  Query,
} from "../models/common";
@Injectable({ providedIn: "root" })
export class IdentityService {
  private api = inject(ApiService);
  readonly notificationChanges = new Subject<void>();
  profile() {
    return this.api.get<Company>("/companies/me");
  }
  update(body: CompanyUpdate) {
    return this.api.patch<Company>("/companies/me", body);
  }
  changePassword(body: {
    currentPassword: string;
    newPassword: string;
    version?: number;
  }) {
    return this.api.post("/companies/me/change-password", body);
  }
  verification() {
    return this.api.get<Verification>("/companies/me/verification");
  }
  history() {
    return this.api.get<Content<History>>("/companies/me/verification/history");
  }
  upload(type: CompanyDocumentType, file: File) {
    return this.api.upload<CompanyDocument>(
      "/companies/me/documents",
      type,
      file,
    );
  }
  documents() {
    return this.api.get<{ documents: CompanyDocument[] }>(
      "/companies/me/documents",
    );
  }
  download(id: string, name: string) {
    return this.api.download(
      "/companies/me/documents/" + id + "/download",
      name,
    );
  }
  submit(version?: number) {
    return this.api.post<Company>("/companies/me/verification/submit", {
      version,
    });
  }
  notifications(query: Query = {}) {
    return this.api.get<Page<Notification>>("/notifications", query);
  }
  unread() {
    return this.api.get<{ unreadCount: number }>("/notifications/unread-count");
  }
  async read(id: string) {
    const result = await this.api.patch<Notification>(
      "/notifications/" + id + "/read",
    );
    this.notificationChanges.next();
    return result;
  }
  async deleteNotification(id: string) {
    await this.api.delete("/notifications/" + id);
    this.notificationChanges.next();
  }
  async readAll() {
    const result = await this.api.patch("/notifications/read-all");
    this.notificationChanges.next();
    return result;
  }
}
