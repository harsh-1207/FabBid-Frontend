import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AdminService } from "../../services/admin.service";
import { AuctionService } from "../../services/auction.service";
import { ProcurementService } from "../../services/procurement.service";
import { OrderService } from "../../services/order.service";
import { SessionService } from "../../core/session.service";
import { PageState, toIso, toLocalInput } from "../../core/page-state";
import { Rfq, Quotation } from "../../models/procurement";
import { Auction } from "../../models/auction";
import { History, RfqStatus } from "../../models/common";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./rfq-detail.component.html",
})
export class RfqDetailComponent implements OnInit {
  state = new PageState();
  private api = inject(ProcurementService);
  private adminApi = inject(AdminService);
  private auctionApi = inject(AuctionService);
  session = inject(SessionService);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  rfq?: Rfq;
  history: History[] = [];
  auction?: Auction;
  quote?: Quotation;
  count = 0;
  reason = "";
  deadlineEdit = false;
  deadline = "";
  get canEditDeadline() {
    return (
      this.buyer &&
      !!this.rfq &&
      ["PUBLISHED", "OPEN", "CLOSED"].includes(this.rfq.rfqStatus) &&
      (!this.auction
        ? this.rfq.rfqStatus === "PUBLISHED"
        : this.auction.auctionStatus === "SCHEDULED" &&
          Date.parse(this.auction.startTime) > Date.now())
    );
  }
  startDeadlineEdit() {
    this.deadline = toLocalInput(this.rfq?.quotationSubmittionDeadline);
    this.deadlineEdit = true;
  }
  async saveDeadline() {
    await this.state.act(async () => {
      if (!this.canEditDeadline)
        throw Error("Deadline can only be changed before the auction starts.");
      const value = toIso(this.deadline);
      if (Date.parse(value) <= Date.now())
        throw Error("Deadline must be in the future.");
      if (
        this.auction &&
        Date.parse(value) > Date.parse(this.auction.startTime)
      )
        throw Error("Deadline cannot be after auction start.");
      await this.api.updateDeadline(this.id, value, this.rfq?.version);
      this.deadlineEdit = false;
      await this.fetch();
    }, "Quotation deadline updated.");
  }
  get admin() {
    return this.session.role() === "ADMIN";
  }
  get buyer() {
    return this.session.role() === "BUYER";
  }
  get supplier() {
    return this.session.role() === "SUPPLIER";
  }
  get open() {
    return (
      this.rfq?.rfqStatus === "OPEN" &&
      Date.parse(this.rfq.quotationSubmittionDeadline) > Date.now()
    );
  }
  get publishable() {
    return (
      this.rfq?.rfqStatus === "DRAFT" &&
      !!this.rfq.items?.length &&
      this.rfq.items.every((i) => i.documents?.length)
    );
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    this.rfq = await (this.admin
      ? this.adminApi.rfq(this.id)
      : this.api.rfq(this.id));
    const [h, a, q] = await Promise.all([
      this.admin
        ? this.adminApi.rfqHistory(this.id)
        : this.api.history(this.id),
      this.admin
        ? this.adminApi.auctions({ rfqId: this.id, size: 1 })
        : this.auctionApi.list({ rfqId: this.id, size: 1 }),
      this.admin
        ? this.adminApi.quotations({ rfqId: this.id, size: 1 })
        : this.api.quotations({ rfqId: this.id, size: 1 }),
    ]);
    this.history = h.content;
    this.auction = a.content[0];
    this.count = q.totalElements;
    if (this.supplier) this.quote = q.content[0];
  }
  async publish() {
    if (!await confirmAction("Publish the RFQ?")) return;
    await this.state.act(async () => {
      if (this.admin)
        await this.adminApi.changeRfqStatus(
          this.id,
          "PUBLISHED",
          this.reason || "Published by administrator",
          this.rfq?.version,
        );
      else await this.api.publish(this.id, this.rfq?.version);
      await this.fetch();
    }, "RFQ published.");
  }
  async status(status: RfqStatus) {
    if (!this.reason.trim()) {
      this.state.error = "Enter a reason.";
      return;
    }
    if (!await confirmAction("Confirm RFQ status " + status + "?")) return;
    await this.state.act(async () => {
      if (this.admin)
        await this.adminApi.changeRfqStatus(
          this.id,
          status,
          this.reason,
          this.rfq?.version,
        );
      else await this.api.cancel(this.id, this.reason, this.rfq?.version);
      this.reason = "";
      await this.fetch();
    }, "RFQ status updated.");
  }
}
