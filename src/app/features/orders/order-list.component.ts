import { Component, inject, OnInit } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { OrderService } from "../../services/order.service";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { PageState } from "../../core/page-state";
import { ORDER_STATUSES, Page } from "../../models/common";
import { Order } from "../../models/order";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./order-list.component.html",
})
export class OrderListComponent implements OnInit {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(OrderService);
  private admin = inject(AdminService);
  private procurement = inject(ProcurementService);
  titles: Record<string, string> = {};
  rfqNumbers: Record<string, string> = {};
  get buyer() {
    return this.session.role() === "BUYER";
  }
  data?: Page<Order>;
  statuses = ORDER_STATUSES;
  status = "";
  q = "";
  ngOnInit() {
    void this.reload();
  }
  async reload(page = 0) {
    await this.state.load(async () => {
      const query = { status: this.status, q: this.q, page, size: 20 };
      this.data = await (this.session.role() === "ADMIN"
        ? this.admin.orders(query)
        : this.api.list(query));
      const ids = [...new Set(this.data.content.map((row) => row.rfqId))];
      await Promise.all(
        ids.map(async (id) => {
          try {
            const rfq = await (this.session.role() === "ADMIN"
              ? this.admin.rfq(id)
              : this.procurement.rfq(id));
            this.titles[id] = rfq.title;
            this.rfqNumbers[id] = rfq.rfqNumber;
          } catch {
            this.titles[id] = "RFQ unavailable";
            this.rfqNumbers[id] = id;
          }
        }),
      );
    });
  }
}
