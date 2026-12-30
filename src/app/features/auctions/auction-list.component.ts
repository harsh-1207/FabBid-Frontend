import {allPages,matches,localPage} from "../../core/list-filter";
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
  private rows: Auction[] = [];
  rfqName="";
  auctionId="";
  private scopeRfqId=this.rfqId;
  ngOnInit() {
    void this.reload();
  }
  async reload(){await this.state.load(async()=>{
    const rows=await allPages((page,size)=>this.session.role()==="ADMIN"?this.admin.auctions({rfqId:this.scopeRfqId,page,size}):this.api.list({rfqId:this.scopeRfqId,page,size}));
    await Promise.all([...new Set(rows.map(r=>r.rfqId))].map(async id=>{try{this.titles[id]=(await(this.session.role()==="ADMIN"?this.admin.rfq(id):this.procurement.rfq(id))).title;}catch{this.titles[id]="RFQ unavailable";}}));this.rows=rows;this.filter();
  });}
  filter(page=0){this.data=localPage(this.rows.filter(r=>matches(this.rfqName,this.titles[r.rfqId])&&matches(this.auctionId,r.id,r.auctionNumber)&&matches(this.rfqId,r.rfqId)&&(!this.status||r.auctionStatus===this.status)),page);}
  reset(){this.rfqName="";this.auctionId="";this.rfqId=this.scopeRfqId;this.status="";this.filter();}

}
