import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { PageState } from "../../core/page-state";
import { AdminService } from "../../services/admin.service";
import { Company, CompanyDocument } from "../../models/identity";
import {
  COMPANY_DOCUMENT_TYPES,
  CompanyDocumentType,
  History,
} from "../../models/common";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./company-detail.component.html",
})
export class CompanyDetailComponent implements OnInit {
  state = new PageState();
  private api = inject(AdminService);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  company?: Company;
  docs: CompanyDocument[] = [];
  history: History[] = [];
  types = COMPANY_DOCUMENT_TYPES;
  remarks: Record<string, string> = {};
  decisionReason = "";
  get canApprove() {
    return (
      this.company?.verificationStatus === "PENDING" &&
      this.types.every((t) => this.doc(t)?.documentStatus === "ACCEPTED")
    );
  }
  get canReject() {
    return (
      this.company?.verificationStatus === "PENDING" &&
      this.docs.some((d) => d.documentStatus === "REJECTED")
    );
  }
  doc(t: CompanyDocumentType) {
    return this.docs.find((d) => d.documentType === t);
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    const [c, d, h] = await Promise.all([
      this.api.company(this.id),
      this.api.companyDocuments(this.id),
      this.api.companyHistory(this.id),
    ]);
    this.company = c;
    this.docs = d.content;
    this.history = h.content;
  }
  async review(d: CompanyDocument, status: "ACCEPTED" | "REJECTED") {
    if (status === "REJECTED" && !this.remarks[d.id]?.trim()) {
      this.state.error = "Enter a rejection reason.";
      return;
    }
    await this.state.act(async () => {
      await this.api.review(
        this.id,
        d.id,
        status,
        this.remarks[d.id] || "",
        d.version,
      );
      await this.fetch();
    }, "Document reviewed.");
  }
  async decision(action: "approve" | "reject" | "activate" | "deactivate") {
    if (action !== "approve" && !this.decisionReason.trim()) {
      this.state.error = "Enter the reason for this action.";
      return;
    }
    if (
      !await confirmAction("Confirm " + action + " for " + this.company?.companyName + "?")
    )
      return;
    await this.state.act(async () => {
      await this.api.companyDecision(
        this.id,
        action,
        this.decisionReason,
        this.company?.version,
      );
      this.decisionReason = "";
      await this.fetch();
    }, "Company updated.");
  }
}
