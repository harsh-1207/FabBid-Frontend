import {allPages,matches,localPage} from "../../core/list-filter";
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
  private rows: Order[] = [];
  rfqName="";
  statuses = ORDER_STATUSES;
  status = "";
  q = "";
  ngOnInit() {
    void this.reload();
  }
  async reload(){await this.state.load(async()=>{
    const rows=await allPages((page,size)=>this.session.role()==="ADMIN"?this.admin.orders({page,size}):this.api.list({page,size}));
    await Promise.all([...new Set(rows.map(r=>r.rfqId))].map(async id=>{try{const r=await(this.session.role()==="ADMIN"?this.admin.rfq(id):this.procurement.rfq(id));this.titles[id]=r.title;this.rfqNumbers[id]=r.rfqNumber;}catch{this.titles[id]="RFQ unavailable";this.rfqNumbers[id]=id;}}));this.rows=rows;this.filter();
  });}
  filter(page=0){this.data=localPage(this.rows.filter(r=>matches(this.rfqName,this.titles[r.rfqId])&&matches(this.q,r.id,r.poNumber)&&(!this.status||r.orderStatus===this.status)),page);}
  reset(){this.rfqName="";this.q="";this.status="";this.filter();}

}
