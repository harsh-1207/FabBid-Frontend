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
  async reload(page = 0) {
    await this.state.load(async () => {
      this.data = await this.api.companies({ ...this.filters, page, size: 20 });
    });
  }
  reset() {
    this.filters = {
      q: "",
      companyRole: "",
      status: "",
      verificationStatus: "",
      industry: "",
    };
    void this.reload();
  }
}
