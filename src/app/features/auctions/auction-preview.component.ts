import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { ProcurementService } from "../../services/procurement.service";
import { AuctionService } from "../../services/auction.service";
import { Auction } from "../../models/auction";
import { Rfq, Quotation } from "../../models/procurement";
import { PageState } from "../../core/page-state";

@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./auction-preview.component.html",
})
export class AuctionPreviewComponent implements OnInit {
  private api = inject(ProcurementService);
  private auctions = inject(AuctionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  state = new PageState();
  auction?: Auction;
  rfq?: Rfq;
  quote?: Quotation;
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(async () => {
      this.quote = await this.api.quotation(this.id);
      this.auction = await this.api.quotationAuction(this.id);
      this.rfq = await this.api.rfq(this.quote.rfqId);
      const visible = await this.auctions.list({
        rfqId: this.quote.rfqId,
        size: 1,
      });
      if (visible.content.some((a) => a.id === this.auction?.id))
        await this.router.navigate(["/supplier/auctions", this.auction.id]);
    });
  }
}
