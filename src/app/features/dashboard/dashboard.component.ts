import { Component, inject, OnInit } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { PageState } from "../../core/page-state";
import { SessionService } from "../../core/session.service";
import { ProcurementService } from "../../services/procurement.service";
import { RfqLabel, RfqLabelsService } from "../../services/rfq-labels.service";
import { AuctionService } from "../../services/auction.service";
import { OrderService } from "../../services/order.service";
import { IdentityService } from "../../services/identity.service";
import { AdminService } from "../../services/admin.service";
import { Dashboard } from "../../models/admin";
import { Rfq, Quotation } from "../../models/procurement";
import { Auction } from "../../models/auction";
import { Order } from "../../models/order";
import { Notification } from "../../models/identity";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./dashboard.component.html",
})
export class DashboardComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private procurement = inject(ProcurementService);
  private auctions = inject(AuctionService);
  private orders = inject(OrderService);
  private identity = inject(IdentityService);
  private admin = inject(AdminService);
  private rfqLabels = inject(RfqLabelsService);
  labels: Record<string, RfqLabel | undefined> = {};
  dashboard?: Dashboard;
  stats: { title: string; value: number; path: string; caption: string }[] = [];
  rfqs: Rfq[] = [];
  auctionRows: Auction[] = [];
  orderRows: Order[] = [];
  notifications: Notification[] = [];
  get isAdmin() {
    return this.session.role() === "ADMIN";
  }
  get isBuyer() {
    return this.session.role() === "BUYER";
  }
  ngOnInit() {
    void this.reload();
  }
  total(values?: Record<string, number>) {
    return Object.values(values || {}).reduce((a, b) => a + b, 0);
  }
  entries(values?: Record<string, number>) {
    return Object.entries(values || {});
  }
  async reload() {
    await this.state.load(async () => {
      const p = this.session.prefix();
      if (this.isAdmin) {
        const d = await this.admin.dashboard();
        this.dashboard = d;
        this.stats = [
          {
            title: "Companies",
            value: this.total(d.companies),
            path: p + "/companies",
            caption: "Registered accounts",
          },
          {
            title: "Pending verification",
            value: d.companyVerification["PENDING"] || 0,
            path: p + "/companies",
            caption: "Awaiting review",
          },
          {
            title: "RFQs",
            value: this.total(d.rfqs),
            path: p + "/rfqs",
            caption: "Across all companies",
          },
          {
            title: "Live auctions",
            value: d.auctions["LIVE"] || 0,
            path: p + "/auctions",
            caption: "Currently active",
          },
          {
            title: "Quotations",
            value: this.total(d.quotations),
            path: p + "/quotations",
            caption: "All quotation records",
          },
          {
            title: "Orders",
            value: this.total(d.orders),
            path: p + "/orders",
            caption: "All purchase orders",
          },
        ];
        return;
      }
      if (!this.session.approved()) return;
      const [r, q, a, live, o, n] = await Promise.all([
        this.procurement.rfqs({ page: 0, size: 5 }),
        this.procurement.quotations({ page: 0, size: 1 }),
        this.auctions.list({ page: 0, size: 5 }),
        this.auctions.list({ status: "LIVE", size: 1 }),
        this.orders.list({ page: 0, size: 5 }),
        this.identity.notifications({ page: 0, size: 5 }),
      ]);
      this.rfqs = r.content;
      this.auctionRows = a.content;
      this.orderRows = o.content;
      this.notifications = n.content;
      this.labels = await this.rfqLabels.lookup(
        [
          ...a.content.map((row) => row.rfqId),
          ...o.content.map((row) => row.rfqId),
        ],
        r.content,
      );
      this.stats = [
        {
          title: this.isBuyer ? "My RFQs" : "Available RFQs",
          value: r.totalElements,
          path: p + "/rfqs",
          caption: this.isBuyer
            ? "All your RFQs"
            : "Matching open requirements",
        },
        {
          title: "Quotations",
          value: q.totalElements,
          path: p + "/quotations",
          caption: this.isBuyer
            ? "Visible submitted quotes"
            : "Your quotations",
        },
        {
          title: "Live auctions",
          value: live.totalElements,
          path: p + "/auctions",
          caption: "Currently active",
        },
        {
          title: "Orders",
          value: o.totalElements,
          path: p + "/orders",
          caption: "Purchase orders",
        },
      ];
    });
  }
}
