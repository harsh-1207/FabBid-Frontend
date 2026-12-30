import {validPassword,validGst,validRegistration} from "../../core/validation";
import { Component, inject, OnInit } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { IdentityService } from "../../services/identity.service";
import { AuthService } from "../../services/auth.service";
import { SessionService } from "../../core/session.service";
import { Company, CompanyDocument, CompanyUpdate } from "../../models/identity";
import {
  CompanyDocumentType,
  COMPANY_DOCUMENT_TYPES,
  History,
  INDUSTRIES,
  Industry,
} from "../../models/common";
import { PageState, requireFile } from "../../core/page-state";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./profile.component.html",
})
export class ProfileComponent implements OnInit {
  state = new PageState();
  private api = inject(IdentityService);
  private auth = inject(AuthService);
  session = inject(SessionService);
  company?: Company;
  docs: CompanyDocument[] = [];
  history: History[] = [];
  types = COMPANY_DOCUMENT_TYPES;
  industries = INDUSTRIES;
  profile = {
    companyName: "",
    industry: "" as Industry | "",
    gstNumber: "",
    registrationNumber: "",
    website: "",
    contactNumber: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    stateName: "",
    postalCode: "",
    country: "India",
  };
  password = { currentPassword: "", newPassword: "", confirm: "" };
  files: Partial<Record<CompanyDocumentType, File>> = {};
  get isAdmin() {
    return this.session.role() === "ADMIN";
  }
  passwordValid(value:string){return validPassword(value);}
  get canUpload() {
    return (
      !this.isAdmin &&
      ["NOT_SUBMITTED", "REJECTED"].includes(
        this.company?.verificationStatus || "",
      )
    );
  }
  get legalEditable() {
    return (
      this.company?.verificationStatus === "NOT_SUBMITTED" &&
      this.docs.length === 0
    );
  }
  get ready() {
    return (
      this.types.every(
        (t) => this.doc(t) && this.doc(t)?.documentStatus !== "REJECTED",
      ) && this.canUpload
    );
  }
  doc(type: CompanyDocumentType) {
    return this.docs.find((d) => d.documentType === type);
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    const c = await this.api.profile();
    this.company = c;
    this.session.update(c);
    if (!this.isAdmin) {
      const [v, h] = await Promise.all([
        this.api.verification(),
        this.api.history(),
      ]);
      this.docs = v.documents;
      this.history = h.content;
    }
    this.profile = {
      companyName: c.companyName,
      industry: c.industry || "",
      gstNumber: c.gstNumber || "",
      registrationNumber: c.registrationNumber || "",
      website: c.website || "",
      contactNumber: c.contactNumber || "",
      addressLine1: c.addressLine1 || "",
      addressLine2: c.addressLine2 || "",
      city: c.city || "",
      stateName: c.stateName || "",
      postalCode: c.postalCode || "",
      country: c.country || "India",
    };
  }
  select(type: CompanyDocumentType, event: Event) {
    const input = event.target as HTMLInputElement;
    const f = input.files?.[0];
    if (f) this.files[type] = f;
  }
  async save() {
    await this.state.act(async () => {
      if (!this.company) return;
      const {
        companyName,
        industry,
        gstNumber,
        registrationNumber,
        ...contacts
      } = this.profile;
      const body: CompanyUpdate = {
        ...contacts,
        version: this.company.version,
      };
      if (this.legalEditable) {
        if (!companyName.trim() || !industry)
          throw Error("Company name and industry are required.");
        if(!validGst(gstNumber)||!validRegistration(registrationNumber))throw Error("Enter valid GSTIN and CIN/LLPIN.");
        Object.assign(body, {
          companyName,
          industry,
          gstNumber,
          registrationNumber,
        });
      }
      await this.api.update(body);
      await this.fetch();
    }, "Company profile updated.");
  }
  async upload(type: CompanyDocumentType) {
    await this.state.act(async () => {
      await this.api.upload(type, requireFile(this.files[type] || null));
      delete this.files[type];
      await this.fetch();
    }, "Document uploaded.");
  }
  async submit() {
    await this.state.act(async () => {
      if (!this.ready)
        throw Error(
          "Upload all three required documents and replace rejected files.",
        );
      await this.api.submit(this.company?.version);
      await this.fetch();
    }, "Verification submitted for admin review.");
  }
  passwordOpen = false;
  async changePassword() {
    await this.state.act(async () => {
      const p = this.password;
      if (
        !p.currentPassword ||
        !validPassword(p.newPassword) ||
        p.newPassword !== p.confirm
      )
        throw Error(
          "Enter your current password and matching new passwords. Atleast 12 characters, atleast 1 special character, atleast 1 numeric (maximum 72 UTF-8 bytes).",
        );
      await this.api.changePassword({
        currentPassword: p.currentPassword,
        newPassword: p.newPassword,
        version: this.company?.version,
      });
      this.password = { currentPassword: "", newPassword: "", confirm: "" };
      this.passwordOpen = false;
      await this.fetch();
    }, "Password changed.");
  }
}
