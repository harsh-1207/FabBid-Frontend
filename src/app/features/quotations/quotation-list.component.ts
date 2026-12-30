import {allPages,matches,localPage} from "../../core/list-filter";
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
  private rows: Quotation[] = [];
  rfqName="";
  quotationId="";
  private scopeRfqId=this.rfqId;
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
  async reload(){await this.state.load(async()=>{
    const rows=await allPages((page,size)=>this.isAdmin?this.admin.quotations({rfqId:this.scopeRfqId,page,size}):this.api.quotations({rfqId:this.scopeRfqId,page,size}));
    if(this.isAdmin){const labels:Record<string,RfqLabel|undefined>={};for(const id of new Set(rows.map(r=>r.rfqId))){try{const r=await this.admin.rfq(id);labels[id]={title:r.title,rfqNumber:r.rfqNumber};}catch{labels[id]={title:"RFQ unavailable",rfqNumber:id};}}this.labels=labels;}
    else await Promise.all([this.labelsService.lookup(rows.map(r=>r.rfqId)).then(labels=>this.labels=labels),this.isBuyer?this.loadSupplierNames(rows):Promise.resolve()]);
    this.rows=rows;this.filter();
  });}
  filter(page=0){this.data=localPage(this.rows.filter(r=>matches(this.rfqName,this.labels[r.rfqId]?.title)&&matches(this.quotationId,r.id,r.quoteNumber)&&matches(this.rfqId,r.rfqId,this.labels[r.rfqId]?.rfqNumber)&&(!this.status||r.quotationStatus===this.status)),page);}
  reset(){this.rfqName="";this.quotationId="";this.rfqId=this.scopeRfqId;this.status="";this.filter();}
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
