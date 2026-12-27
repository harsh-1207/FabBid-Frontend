import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AdminService } from "../../services/admin.service";
import { ProcurementService } from "../../services/procurement.service";
import { RfqLabel, RfqLabelsService } from "../../services/rfq-labels.service";
import { SessionService } from "../../core/session.service";
import { PageState } from "../../core/page-state";
import { Page, QUOTE_STATUSES } from "../../models/common";
import { Quotation } from "../../models/procurement";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./quotation-list.component.html",
})
export class QuotationListComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(ProcurementService);
  private admin = inject(AdminService);
  private route = inject(ActivatedRoute);
  rfqId =
    this.route.snapshot.paramMap.get("id") ||
    this.route.snapshot.queryParamMap.get("rfqId") ||
    "";
  status = "";
  statuses = QUOTE_STATUSES;
  data?: Page<Quotation>;
  private labelsService = inject(RfqLabelsService);
  labels: Record<string, RfqLabel | undefined> = {};
  supplierNames: Record<string, string> = {};
  get isBuyer() {
    return this.session.role() === "BUYER";
  }
  get isAdmin() {
    return this.session.role() === "ADMIN";
  }
  ngOnInit() {
    void this.reload();
  }
  async reload(page = 0) {
    await this.state.load(async () => {
      const query = { rfqId: this.rfqId, status: this.status, page, size: 20 };
      this.data = await (this.isAdmin
        ? this.admin.quotations(query)
        : this.api.quotations(query));
      if (!this.isAdmin) {
        const rows = this.data.content;
        await Promise.all([
          this.labelsService
            .lookup(rows.map((row) => row.rfqId))
            .then((labels) => (this.labels = labels)),
          this.isBuyer ? this.loadSupplierNames(rows) : Promise.resolve(),
        ]);
      }
    });
  }
  private async loadSupplierNames(rows: Quotation[]) {
    const suppliers = new Map(
      rows.map((row) => [row.supplierCompanyId, row.id]),
    );
    const names: Record<string, string> = {};
    await Promise.all(
      [...suppliers].map(async ([supplierId, quotationId]) => {
        try {
          const profile = await this.api.supplierProfile(quotationId);
          names[supplierId] = profile.company.companyName;
        } catch {
          names[supplierId] = "Supplier unavailable";
        }
      }),
    );
    this.supplierNames = names;
  }
}
