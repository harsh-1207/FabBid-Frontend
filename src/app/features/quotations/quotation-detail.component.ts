import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit, HostListener } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { ProcurementService } from "../../services/procurement.service";
import { AuctionService } from "../../services/auction.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { PageState, errorText } from "../../core/page-state";
import {
  Quotation,
  Rfq,
  SupplierRating,
  SupplierProfile,
} from "../../models/procurement";
import { Auction } from "../../models/auction";
import { QuoteStatus } from "../../models/common";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./quotation-detail.component.html",
})
export class QuotationDetailComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(ProcurementService);
  private admin = inject(AdminService);
  private auctions = inject(AuctionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  quote?: Quotation;
  rfq?: Rfq;
  auction?: Auction;
  previewAuction?: Auction;
  rating?: SupplierRating;
  ratingError = "";
  reason = "";
  profileOpen = false;
  profile?: SupplierProfile;
  profileLoading = false;
  profileError = "";
  get isAdmin() {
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
  get beforeStart() {
    return (
      this.auction?.auctionStatus === "SCHEDULED" &&
      Date.parse(this.auction.startTime) > Date.now()
    );
  }
  get editable() {
    return (
      this.open &&
      this.quote &&
      ["DRAFT", "WITHDRAWN"].includes(this.quote.quotationStatus)
    );
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    this.quote = await (this.isAdmin
      ? this.admin.quotation(this.id)
      : this.api.quotation(this.id));
    const rfqId = this.quote.rfqId;
    const [r, a] = await Promise.all([
      this.isAdmin ? this.admin.rfq(rfqId) : this.api.rfq(rfqId),
      this.isAdmin
        ? this.admin.auctions({ rfqId, size: 1 })
        : this.auctions.list({ rfqId, size: 1 }),
    ]);
    this.rfq = r;
    this.auction = a.content[0];
    this.previewAuction = undefined;
    if (this.supplier && !this.auction) {
      try {
        this.previewAuction = await this.api.quotationAuction(this.id);
      } catch {
        /* No associated auction is available. */
      }
    }
    if (this.buyer) {
      try {
        this.profile = await this.api.supplierProfile(this.id);
        this.rating = this.profile.rating;
        this.ratingError = "";
      } catch (e) {
        this.ratingError = errorText(e);
      }
    }
  }
  @HostListener("document:keydown.escape") closeProfile() {
    this.profileOpen = false;
  }
  async showProfile() {
    this.profileOpen = true;
    this.profileLoading = true;
    this.profileError = "";
    try {
      this.profile = await this.api.supplierProfile(this.id);
    } catch (e) {
      this.profileError = errorText(e);
    } finally {
      this.profileLoading = false;
    }
  }
  async action(action: "submit" | "withdraw" | "reject") {
    if (
      (action === "withdraw" || action === "reject") &&
      !this.reason.trim() &&
      action === "reject"
    ) {
      this.state.error = "Enter a rejection reason.";
      return;
    }
    if (!await confirmAction("Confirm " + action + " quotation?")) return;
    await this.state.act(async () => {
      await this.api.quoteAction(
        this.id,
        action,
        this.quote?.version,
        this.reason || undefined,
      );
      this.reason = "";
      if (action === "reject" && this.buyer && this.quote) {
        await this.router.navigate([
          "/buyer/rfqs",
          this.quote.rfqId,
          "quotations",
        ]);
      } else await this.fetch();
    }, "Quotation updated.");
  }
  async adminStatus(status: QuoteStatus) {
    if (!this.reason.trim()) {
      this.state.error = "Enter a reason.";
      return;
    }
    if (!await confirmAction("Change quotation status?")) return;
    await this.state.act(async () => {
      await this.admin.changeQuoteStatus(
        this.id,
        status,
        this.reason,
        this.quote?.version,
      );
      this.reason = "";
      await this.fetch();
    }, "Quotation status updated.");
  }
}
