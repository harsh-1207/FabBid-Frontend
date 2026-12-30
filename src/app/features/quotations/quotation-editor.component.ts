import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { ProcurementService } from "../../services/procurement.service";
import { PageState } from "../../core/page-state";
import { Quotation, QuotationRequest, Rfq } from "../../models/procurement";
interface LineForm {
  rfqItemId: string;
  itemName: string;
  quantity: number;
  unitPrice: number | null;
  leadTimeDays: number | null;
  remarks: string;
}
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./quotation-editor.component.html",
})
export class QuotationEditorComponent implements OnInit {
  state = new PageState();
  private api = inject(ProcurementService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  id = this.route.snapshot.paramMap.get("id");
  rfqId = this.route.snapshot.queryParamMap.get("rfqId") || "";
  rfq?: Rfq;
  quote?: Quotation;
  lines: LineForm[] = [];
  remarks = "";
  get editable() {
    return (
      this.rfq?.rfqStatus === "OPEN" &&
      Date.parse(this.rfq.quotationSubmittionDeadline) > Date.now() &&
      (!this.quote ||
        ["DRAFT", "WITHDRAWN"].includes(this.quote.quotationStatus))
    );
  }
  get total() {
    return this.lines.reduce(
      (sum, l) => sum + Math.round((l.unitPrice ?? 0) * l.quantity * 100) / 100,
      0,
    );
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(async () => {
      if (this.id) {
        this.quote = await this.api.quotation(this.id);
        this.rfqId = this.quote.rfqId;
      }
      if (!this.rfqId) throw Error("Select an RFQ first.");
      this.rfq = await this.api.rfq(this.rfqId);
      if (!this.id) {
        const existing = await this.api.quotations({
          rfqId: this.rfqId,
          size: 1,
        });
        if (existing.content.length) {
          await this.router.navigate([
            "/supplier/quotations",
            existing.content[0].id,
          ]);
          return;
        }
      }
      this.remarks = this.quote?.remarks || "";
      this.lines = (this.rfq.items || []).map((item) => {
        const q = this.quote?.items?.find((x) => x.rfqItemId === item.id);
        return {
          rfqItemId: item.id,
          itemName: item.itemName,
          quantity: item.quantity,
          unitPrice: q?.unitPrice ?? null,
          leadTimeDays: q?.leadTimeDays ?? null,
          remarks: q?.remarks || "",
        };
      });
    });
  }
  async save(submit = false) {
    await this.state.act(
      async () => {
        if (
          !this.editable ||
          !this.lines.length ||
          this.lines.some(
            (l) =>
              l.unitPrice == null ||
              !Number.isFinite(l.unitPrice) ||
              l.unitPrice < 0,
          )
        )
          throw Error(
            "Complete valid pricing for every RFQ item before saving.",
          );
        const body: QuotationRequest = {
          remarks: this.remarks,
          version: this.quote?.version,
          items: this.lines.map((l) => ({
            rfqItemId: l.rfqItemId,
            unitPrice: l.unitPrice!,
            leadTimeDays: l.leadTimeDays,
            remarks: l.remarks,
          })),
        };
        const q = await (this.id
          ? this.api.editQuote(this.id, body)
          : this.api.createQuote(this.rfqId, body));
        this.quote = q;
        this.id = q.id;
        if (submit)
          this.quote = await this.api.quoteAction(q.id, "submit", q.version);
        await this.router.navigate(["/supplier/quotations", q.id]);
      },
      submit ? "Quotation submitted." : "Quotation draft saved.",
    );
  }
}
