import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AuctionService } from "../../services/auction.service";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { AUCTION_STATUSES, Page } from "../../models/common";
import { Auction } from "../../models/auction";
import { PageState } from "../../core/page-state";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./auction-list.component.html",
})
export class AuctionListComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(AuctionService);
  private admin = inject(AdminService);
  private procurement = inject(ProcurementService);
  titles: Record<string, string> = {};
  private route = inject(ActivatedRoute);
  statuses = AUCTION_STATUSES;
  status = "";
  rfqId = this.route.snapshot.queryParamMap.get("rfqId") || "";
  data?: Page<Auction>;
  ngOnInit() {
    void this.reload();
  }
  async reload(page = 0) {
    await this.state.load(async () => {
      const q = { status: this.status, rfqId: this.rfqId, page, size: 20 };
      this.data = await (this.session.role() === "ADMIN"
        ? this.admin.auctions(q)
        : this.api.list(q));
      const ids = [...new Set(this.data.content.map((row) => row.rfqId))];
      await Promise.all(
        ids.map(async (id) => {
          try {
            this.titles[id] = (
              await (this.session.role() === "ADMIN"
                ? this.admin.rfq(id)
                : this.procurement.rfq(id))
            ).title;
          } catch {
            this.titles[id] = "RFQ unavailable";
          }
        }),
      );
    });
  }
}
