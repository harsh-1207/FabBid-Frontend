import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit, OnDestroy } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { OrderService } from "../../services/order.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import { Payments } from "../../models/payment";
import { PageState, errorText,requireFile } from "../../core/page-state";
import {
  Order,
  Production,
  Feedback,
  FeedbackRequest,
  OrderAction,
} from "../../models/order";
import { History } from "../../models/common";
import { SupplierRating } from "../../models/procurement";
import { ProcurementService } from "../../services/procurement.service";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./order-detail.component.html",
})
export class OrderDetailComponent implements OnInit, OnDestroy {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(OrderService);
  private adminApi = inject(AdminService);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  order?: Order;
  payments?: Payments;
  paymentStages = ['advance','balance'] as const;
  paymentFiles:Partial<Record<'advance'|'balance',File>>={};
  paymentReferences={advance:'',balance:''}; paymentRemarks={advance:'',balance:''};
  chooseProof(stage:'advance'|'balance',event:Event){const file=(event.target as HTMLInputElement).files?.[0];if(file)this.paymentFiles[stage]=file;}
  async submitProof(stage:'advance'|'balance'){await this.state.act(async()=>{const file=requireFile(this.paymentFiles[stage]||null);if(!this.paymentReferences[stage].trim())throw Error('Enter transaction reference');await this.api.submitProof(this.id,stage,this.paymentReferences[stage],file);delete this.paymentFiles[stage];await this.fetch();},'Payment proof submitted.');}
  async reviewProof(stage:'advance'|'balance',verified:boolean){if(!verified&&!this.paymentRemarks[stage].trim()){this.state.error='Enter rejection remarks.';return;}if(!await confirmAction(verified?'Confirm receipt of payment?':'Reject this proof?'))return;await this.state.act(async()=>{await this.api.reviewProof(this.id,stage,verified,this.paymentRemarks[stage]);this.paymentRemarks[stage]='';await this.fetch();},'Payment reviewed.');}
  async downloadPo(){if(this.order)await this.state.act(()=>this.api.downloadPo(this.id,this.order!.poNumber),"PO downloaded.");}
  async downloadPayment(stage:'advance'|'balance',kind:'invoice'|'proof'){await this.state.act(()=>this.api.downloadPayment(this.id,stage,kind,kind==='invoice'?this.payments![stage].invoiceNumber+'.pdf':this.payments![stage].filename||'proof'),'Document downloaded.');}

  production?: Production | null;
  history: History[] = [];
  feedback?: Feedback | null;
  rating?: SupplierRating;
  feedbackEligible = false;
  feedbackError = "";
  private procurement = inject(ProcurementService);
  rfqTitle = "";
  supplierName = "";
  remarks = "";
  reason = "";
  completion = "";
  moderationReason = "";
  clock = Date.now();
  private timer?: ReturnType<typeof setInterval>;
  ratings: [keyof Omit<FeedbackRequest, "comments">, string][] = [
    ["productQualityRating", "Product quality"],
    ["deliveryTimelinessRating", "Delivery timeliness"],
    ["communicationRating", "Communication"],
    ["serviceEfficiencyRating", "Service efficiency"],
  ];
  get admin() {
    return this.session.role() === "ADMIN";
  }
  get buyer() {
    return this.session.role() === "BUYER";
  }
  get supplier() {
    return this.session.role() === "SUPPLIER";
  }
  get remaining() {
    const deadline =
      this.order?.responseDeadline ||
      (this.order?.createdAt
        ? new Date(
            Date.parse(this.order.createdAt) + 24 * 3600000,
          ).toISOString()
        : "");
    return deadline ? Math.max(0, Date.parse(deadline) - this.clock) : 0;
  }
  get timeLeft() {
    const s = Math.floor(this.remaining / 1000);
    return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
      .map((x) => String(x).padStart(2, "0"))
      .join(":");
  }
  stages = [
    { status: "ORDER_ACCEPTED", label: "Order accepted" },
    { status: "MANUFACTURING_STARTED", label: "Manufacturing started" },
    { status: "READY_FOR_DISPATCH", label: "Ready for dispatch" },
    { status: "OUT_FOR_DELIVERY", label: "Order dispatched" },
    { status: "DELIVERED", label: "Order delivered" },
  ];
  get stageIndex() {
    return this.stages.findIndex((s) => s.status === this.order?.orderStatus);
  }
  stageDate(status: string) {
    return this.history.find((h) => h.newStatus === status)?.changedAt;
  }
  get canCancel() {
    return (
      this.buyer &&
      !!this.order &&
      ["ORDER_CREATED", "ORDER_ACCEPTED"].includes(this.order.orderStatus) && !this.payments?.cancellationLocked
    );
  }
  ngOnInit() {
    void this.reload();
    this.timer = setInterval(() => {
      this.clock = Date.now();
    }, 1000);
  }
  ngOnDestroy() {
    clearInterval(this.timer);
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    const [o, p, h] = await Promise.all([
      this.admin ? this.adminApi.order(this.id) : this.api.get(this.id),
      this.admin
        ? this.adminApi.production(this.id)
        : this.api.production(this.id),
      this.admin
        ? this.adminApi.orderHistory(this.id)
        : this.api.history(this.id),
    ]);
    this.order = o;
    this.payments = await this.api.payments(this.id);
    this.production = p.production;
    this.history = h.content;
    this.completion = this.production?.expectedCompletionDate || "";
    if (this.admin)
      this.feedback = (await this.adminApi.feedback(this.id)).feedback;
    if (this.buyer) {
      await Promise.all([
        this.procurement
          .rfq(o.rfqId)
          .then((rfq) => (this.rfqTitle = rfq.title))
          .catch(() => (this.rfqTitle = "RFQ unavailable")),
        this.procurement
          .supplierProfile(o.quotationId)
          .then((profile) => (this.supplierName = profile.company.companyName))
          .catch(() => (this.supplierName = "Supplier unavailable")),
      ]);
      try {
        const e = await this.api.eligibility(this.id);
        this.feedbackEligible = e.eligible;
        this.feedback = e.existing;
        if (o.orderStatus === "DELIVERED")
          this.rating = await this.api.rating(this.id);
        this.feedbackError = "";
      } catch (e) {
        this.feedbackError = errorText(e);
      }
    }
  }
  async action(action: OrderAction) {
    if (["reject", "cancel"].includes(action) && !this.reason.trim()) {
      this.state.error = "Enter a reason for " + action + ".";
      return;
    }
    if (!await confirmAction("Confirm " + action.replace(/-/g, " ") + "?")) return;
    await this.state.act(async () => {
      await this.api.action(this.id, action, {
        version: this.order?.version,
        remarks: this.remarks || undefined,
        reason: this.reason || undefined,
        expectedCompletionDate: this.completion || undefined,
      });
      this.remarks = "";
      this.reason = "";
      await this.fetch();
    }, "Order updated.");
  }
  async moderate(status: "ACTIVE" | "INACTIVE") {
    if (!this.moderationReason.trim()) {
      this.state.error = "Enter a moderation reason.";
      return;
    }
    await this.state.act(async () => {
      await this.adminApi.moderate(this.id, status, this.moderationReason);
      this.moderationReason = "";
      await this.fetch();
    }, "Feedback status updated.");
  }
}
