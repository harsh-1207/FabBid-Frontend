import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AuctionService } from "../../services/auction.service";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { PageState, toIso, toLocalInput } from "../../core/page-state";
import { Rfq } from "../../models/procurement";
import { Auction } from "../../models/auction";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./auction-editor.component.html",
})
export class AuctionEditorComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(AuctionService);
  private procurement = inject(ProcurementService);
  private admin = inject(AdminService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  id = this.route.snapshot.paramMap.get("id");
  rfqId = this.route.snapshot.queryParamMap.get("rfqId") || "";
  rfqs: Rfq[] = [];
  rfq?: Rfq;
  auction?: Auction;
  form = { startTime: "", endTime: "", minimumDecrement: 50, remarks: "" };
  get isAdmin() {
    return this.session.role() === "ADMIN";
  }
  get editable() {
    return (
      !this.id ||
      (this.auction?.auctionStatus === "SCHEDULED" &&
        Date.parse(this.auction.startTime) > Date.now())
    );
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(async () => {
      if (this.id) {
        this.auction = await (this.isAdmin
          ? this.admin.auction(this.id)
          : this.api.get(this.id));
        this.rfqId = this.auction.rfqId;
        this.rfq = await (this.isAdmin
          ? this.admin.rfq(this.rfqId)
          : this.procurement.rfq(this.rfqId));
        this.form = {
          startTime: toLocalInput(this.auction.startTime),
          endTime: toLocalInput(this.auction.endTime),
          minimumDecrement: this.auction.minimumDecrement,
          remarks: this.auction.remarks || "",
        };
      } else {
        const page = await this.procurement.rfqs({
          status: "PUBLISHED",
          size: 100,
        });
        this.rfqs = page.content;
        if (this.rfqId) await this.loadRfq();
        else if (this.rfqs.length === 1) {
          this.rfqId = this.rfqs[0].id;
          await this.loadRfq();
        }
      }
    });
  }
  async selected() {
    await this.state.load(() => this.loadRfq());
  }
  private async loadRfq() {
    if (!this.rfqId) {
      this.rfq = undefined;
      return;
    }
    this.rfq = await this.procurement.rfq(this.rfqId);
    const start = Math.max(
      Date.now() + 60000,
      Date.parse(this.rfq.quotationSubmittionDeadline) + 60000,
    );
    this.form.startTime = toLocalInput(new Date(start).toISOString());
    this.form.endTime = toLocalInput(
      new Date(start + 10 * 60000).toISOString(),
    );
  }
  get minStart(){return toLocalInput(new Date(Math.max(Date.now()+60000,Date.parse(this.rfq?.quotationSubmittionDeadline||"1970-01-01")+60000)).toISOString());}
  get minEnd(){const start=Date.parse(this.form.startTime);return Number.isFinite(start)?toLocalInput(new Date(start+60000).toISOString()):this.minStart;}
  get maxEnd(){return this.rfq?.expectedDeliveryDate ? toLocalInput(new Date(new Date(this.rfq.expectedDeliveryDate+"T00:00").getTime()-60000).toISOString()) : "";}
  async save() {
    await this.state.act(async () => {
      if (!this.rfq || !this.editable)
        throw Error("Choose an eligible published RFQ or scheduled auction.");
      const startTime = toIso(this.form.startTime),
        endTime = toIso(this.form.endTime);
      const start = Date.parse(startTime);
      if (
        start <= Date.now() ||
        start <= Date.parse(this.rfq.quotationSubmittionDeadline) ||
        Date.parse(endTime) <= start || (this.rfq.expectedDeliveryDate && this.form.endTime.slice(0,10) >= this.rfq.expectedDeliveryDate)
      )
        throw Error(
          "Start must be in the future, at or after the quotation deadline, and end must be after start.",
        );

      const body = {
        startTime,
        endTime,
        minimumDecrement: 0.01,
        remarks: this.form.remarks,
        version: this.auction?.version,
      };
      const a = await (this.id
        ? this.isAdmin
          ? this.admin.updateAuction(this.id, body)
          : this.api.update(this.id, body)
        : this.api.create({ ...body, rfqId: this.rfqId }));
      await this.router.navigate([this.session.prefix(), "auctions", a.id]);
    }, "Auction schedule saved.");
  }
}
