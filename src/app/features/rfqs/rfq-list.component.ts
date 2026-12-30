import {allPages,matches,localPage} from "../../core/list-filter";
import { Component, inject, OnInit } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { PageState } from "../../core/page-state";
import { INDUSTRIES, Page, RFQ_STATUSES } from "../../models/common";
import { Rfq } from "../../models/procurement";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./rfq-list.component.html",
})
export class RfqListComponent implements OnInit {
  state = new PageState();
  private procurement = inject(ProcurementService);
  private admin = inject(AdminService);
  session = inject(SessionService);
  statuses = RFQ_STATUSES;
  industries = INDUSTRIES;
  data?: Page<Rfq>;
  private rows: Rfq[] = [];
  rfqIdQuery="";
  filters = { q: "", status: "", industry: "" };
  get buyer() {
    return this.session.role() === "BUYER";
  }
  get supplier() {
    return this.session.role() === "SUPPLIER";
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(async()=>{this.rows=await allPages((page,size)=>this.session.role()==="ADMIN"?this.admin.rfqs({page,size}):this.procurement.rfqs({page,size}));this.filter();});
  }
  filter(page=0){this.data=localPage(this.rows.filter(r=>matches(this.filters.q,r.title)&&matches(this.rfqIdQuery,r.id,r.rfqNumber)&&(!this.filters.status||r.rfqStatus===this.filters.status)&&(!this.filters.industry||r.industry===this.filters.industry)),page);}
  reset(){this.filters={q:"",status:"",industry:""};this.rfqIdQuery="";this.filter();}

}
