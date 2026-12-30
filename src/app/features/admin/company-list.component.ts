import {allPages,matches,localPage} from "../../core/list-filter";
import { Component, inject, OnInit } from "@angular/core";
import { SharedModule } from "../../shared/shared.module";
import { AdminService } from "../../services/admin.service";
import { Company } from "../../models/identity";
import { INDUSTRIES, Page, VERIFICATION_STATUSES } from "../../models/common";
import { PageState } from "../../core/page-state";
import { ActivatedRoute } from "@angular/router";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./company-list.component.html",
})
export class CompanyListComponent implements OnInit {
  state = new PageState();
  private api = inject(AdminService);
  private route = inject(ActivatedRoute);
  data?: Page<Company>;
  private rows: Company[] = [];

  industries = INDUSTRIES;
  verification = VERIFICATION_STATUSES;
  filters = {
    q: "",
    companyRole: "",
    status: "",
    verificationStatus:
      this.route.snapshot.queryParamMap.get("verificationStatus") || "",
    industry: "",
  };
  ngOnInit() {
    void this.reload();
  }
  async reload(){await this.state.load(async()=>{this.rows=await allPages((page,size)=>this.api.companies({page,size}));this.filter();});}
  filter(page=0){const f=this.filters;this.data=localPage(this.rows.filter(r=>matches(f.q,r.companyName,r.email,r.id)&&(!f.companyRole||r.companyRole===f.companyRole)&&(!f.status||r.status===f.status)&&(!f.verificationStatus||r.verificationStatus===f.verificationStatus)&&(!f.industry||r.industry===f.industry)),page);}
  reset(){this.filters={q:"",companyRole:"",status:"",verificationStatus:"",industry:""};this.filter();}

}
