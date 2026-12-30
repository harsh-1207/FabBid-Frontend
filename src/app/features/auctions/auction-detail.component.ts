import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit, OnDestroy } from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { AuctionService } from "../../services/auction.service";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import {
  LiveAuctionService,
  ConnectionState,
} from "../../services/live-auction.service";
import { SessionService } from "../../core/session.service";
import { PageState, errorText } from "../../core/page-state";
import {
  Auction,
  AuctionResult,
  AuctionStanding,
  Bid,
  BidAcknowledgement,
  BidRequest,
  Participant,
} from "../../models/auction";
import { History } from "../../models/common";
import { Rfq } from "../../models/procurement";
import { Order } from "../../models/order";
@Component({
  standalone: true,
  imports: [SharedModule],
  providers: [LiveAuctionService],
  templateUrl: "./auction-detail.component.html",
})
export class AuctionDetailComponent implements OnInit, OnDestroy {
  state = new PageState();
  session = inject(SessionService);
  private api = inject(AuctionService);
  private procurement = inject(ProcurementService);
  private adminApi = inject(AdminService);
  private live = inject(LiveAuctionService);
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get("id")!;
  auction?: Auction;
  rfq?: Rfq;
  standing?: AuctionStanding;
  participants: Participant[] = [];
  bids: Bid[] = [];
  history: History[] = [];
  result?: AuctionResult;
  order?: Order;
  connection: ConnectionState = "disconnected";
  liveError = "";
  lastUpdated?: Date;
  offset = 0;
  clock = Date.now();
  amount: number | null = null;
  ack?: BidAcknowledgement;
  pending?: BidRequest;
  uncertain?: BidRequest;
  bidBusy = false;
  cancelReason = "";
  deliveryDate = "";
  get minDeliveryDate(){const now=new Date();const end=new Date(this.auction?.endTime || now);const d=new Date(Math.max(now.getTime(),end.getTime()));d.setDate(d.getDate()+1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;}
  private tickTimer?: ReturnType<typeof setInterval>;
  private pollTimer?: ReturnType<typeof setInterval>;
  private ackTimer?: ReturnType<typeof setTimeout>;
  private refreshing = false;
  private destroyed = false;
  private socketStarted = false;
  private socketBid = false;
  private socketToken:string|null=null;
  private lastSnapshot=0;
  get admin() {
    return this.session.role() === "ADMIN";
  }
  get buyer() {
    return this.session.role() === "BUYER";
  }
  get supplier() {
    return this.session.role() === "SUPPLIER";
  }
  get active() {
    return (
      this.auction?.auctionStatus === "SCHEDULED" ||
      this.auction?.auctionStatus === "LIVE"
    );
  }
  get finished() {
    return (
      this.auction?.auctionStatus === "CLOSED" ||
      this.auction?.auctionStatus === "COMPLETED"
    );
  }
  get timeRemaining() {
    if (!this.auction || !this.active) return 0;
    return Math.max(
      0,
      Math.ceil(
        (Date.parse(
          this.auction.auctionStatus === "SCHEDULED"
            ? this.auction.startTime
            : this.auction.endTime,
        ) -
          this.clock) /
          1000,
      ),
    );
  }
  get countdown() {
    const t = this.timeRemaining;
    const d = Math.floor(t / 86400),
      h = Math.floor((t % 86400) / 3600),
      m = Math.floor((t % 3600) / 60),
      s = t % 60;
    return (
      (d ? d + "d " : "") +
      [h, m, s].map((n) => String(n).padStart(2, "0")).join(":")
    );
  }
  get canEdit() {
    return (
      (this.admin || this.buyer) &&
      this.auction?.auctionStatus === "SCHEDULED" &&
      Date.parse(this.auction.startTime) > this.clock
    );
  }
  get canJoin() {
    return (
      this.supplier &&
      this.auction?.auctionStatus === "LIVE" &&
      this.auction.participation?.participantStatus === "ENROLLED" &&
      this.timeRemaining > 0
    );
  }
  quickBid(p:number){return Math.floor((this.standing?.bestAmount||0)*(100-p))/100;}
  supplierLabel(id:string){return this.participants.find(p=>p.supplierCompanyId===id)?.supplierName || this.standing?.content.find(p=>p.supplierCompanyId===id)?.supplierName || "Supplier";}
  get minBid(){return Math.ceil((this.standing?.bestAmount||0)*95)/100;}
  get maxBid() {
    return this.standing?.nextMaximumAmount ?? null;
  }
  get canBid() {
    return (
      this.supplier &&
      this.auction?.auctionStatus === "LIVE" &&
      this.auction.participation?.participantStatus === "JOINED" &&
      this.timeRemaining > 0 &&
      this.maxBid !== null &&
      this.maxBid > 0
    );
  }
  get validBid() {
    return (
      this.amount !== null &&
      Number.isFinite(this.amount) &&
      this.amount > 0 &&
      this.maxBid !== null &&
      this.amount <= this.maxBid && this.amount >= this.minBid && Math.abs(this.amount*100-Math.round(this.amount*100))<0.00001
    );
  }
  ngOnInit() {
    void this.reload();
    this.tickTimer = setInterval(() => {
      this.clock = Date.now() + this.offset;
    }, 1000);
    this.pollTimer = setInterval(() => {
      if(this.active && this.socketStarted && !this.pending && this.session.token() && this.socketToken!==this.session.token()) this.connect();
      if ((this.active && (this.connection!=="connected" || this.timeRemaining===0 || Date.now()-this.lastSnapshot>12000)) || (this.finished && !this.result)) void this.refresh();
    }, 4000);
  }
  ngOnDestroy() {
    this.destroyed = true;
    clearInterval(this.tickTimer);
    clearInterval(this.pollTimer);
    clearTimeout(this.ackTimer);
    this.live.stop();
  }
  async reload() {
    await this.state.load(async () => {
      await this.fetch(true);
    });
  }
  async refresh() {
    if (this.refreshing || this.destroyed) return;
    this.refreshing = true;
    try {
      await this.fetch(false);
      this.liveError = "";
    } catch (e) {
      this.liveError = errorText(e);
    } finally {
      this.refreshing = false;
    }
  }
  private async fetch(initial: boolean) {
    const a = await (this.admin
      ? this.adminApi.auction(this.id)
      : this.api.get(this.id));
    if (this.destroyed) return;
    this.auction = a;
    if (a.serverTime) {
      this.offset = Date.parse(a.serverTime) - Date.now();
      this.clock = Date.now() + this.offset;
    }
    if (!this.standing) this.standing = a.standing;
    if (!this.rfq || initial) {
      this.rfq = await (this.admin
        ? this.adminApi.rfq(a.rfqId)
        : this.procurement.rfq(a.rfqId));
      if (initial) {
        this.deliveryDate = this.rfq.expectedDeliveryDate || "";
      }
    }
    const [standing, bids, participants, history] = await Promise.all([
      this.admin ? this.adminApi.standing(this.id) : this.api.standing(this.id),
      this.admin ? this.adminApi.bids(this.id) : this.api.bids(this.id),
      this.admin
        ? this.adminApi.participants(this.id)
        : this.api.participants(this.id),
      this.admin
        ? this.adminApi.auctionHistory(this.id)
        : this.api.history(this.id),
    ]);
    if (this.destroyed) return;
    const names = new Map<string,string>();
    for(const x of this.standing?.content||[])if(x.supplierCompanyId && x.supplierName)names.set(x.supplierCompanyId,x.supplierName);
    standing.content = standing.content.map(x=>({...x,supplierName:x.supplierName||(x.supplierCompanyId?names.get(x.supplierCompanyId):undefined)}));
    this.standing = standing;
    this.bids = bids.content;
    this.participants = participants.content.map(p=>({...p,supplierName:p.supplierName||this.participants.find(old=>old.supplierCompanyId===p.supplierCompanyId)?.supplierName}));
    this.history = history.content;
    this.lastUpdated = new Date();this.lastSnapshot=Date.now();
    if (this.finished) {
      this.result = await (this.admin
        ? this.adminApi.auctionResult(this.id)
        : this.api.result(this.id));
      if (
        a.auctionStatus === "COMPLETED" &&
        (!this.supplier || this.result.won)
      ) {
        try {
          this.order = await this.api.order(this.id);
        } catch {
          this.order = undefined;
        }
      }
    }
    if (this.active && !this.socketStarted) {
      this.connect();
    }
    if (!this.active && this.socketStarted) {
      this.live.stop();
      this.socketStarted = false;
      this.connection = "disconnected";
    }
  }
  connect() {
    if (!this.active) return;
    this.socketStarted = true;
    this.socketToken=this.session.token();
    this.live.start(this.id, {
      onConnection: (s) => {
        this.connection = s;
        if (s === "connected") {
          this.liveError = "";
          void this.refresh();
        } else if (s === "disconnected" && this.pending && this.socketBid)
          this.markUncertain();
      },
      onEvent: () => void this.refresh(),
      onAck: (a) => this.handleAck(a),
      onError: (message) => {
        this.liveError = message;
      },
    });
  }
  async join() {
    await this.state.act(async () => {
      await this.api.join(this.id);
      await this.fetch(false);
    }, "You joined the live auction.");
  }
  private markUncertain() {
    clearTimeout(this.ackTimer);
    this.uncertain = this.pending;
    this.pending = undefined;
    this.bidBusy = false;
    this.socketBid = false;
    this.liveError =
      "Bid acknowledgement was interrupted. Retry the same bid safely before placing a new one.";
    void this.refresh();
  }
  private handleAck(a: BidAcknowledgement) {
    if (
      a.auctionId !== this.id ||
      !this.pending ||
      a.idempotencyKey !== this.pending.idempotencyKey
    )
      return;
    clearTimeout(this.ackTimer);
    this.ack = a;
    this.pending = undefined;
    this.uncertain = undefined;
    this.bidBusy = false;
    this.socketBid = false;
    if (a.accepted) this.amount = null;
    void this.refresh();
  }
  async placeBid() {
    const confirmedAmount=this.amount;
    if(!this.validBid || !(await confirmAction("Confirm bid of "+confirmedAmount+" "+this.auction?.currencyCode+"?"))) return;
    if(this.amount!==confirmedAmount) return;
    if (!this.canBid || !this.validBid || this.bidBusy || this.uncertain)
      return;
    const request = {
      amount: this.amount!,
      idempotencyKey: crypto.randomUUID(),
    };
    this.bidBusy = true;
    this.ack = undefined;
    this.liveError = "";
    this.pending = request;
    try {
      if (this.live.send(this.id, request)) {
        this.socketBid = true;
        this.ackTimer = setTimeout(() => this.markUncertain(), 10000);
        return;
      }
      this.socketBid = false;
      await this.restBid(request);
    } catch (e) {
      this.liveError = errorText(e);
      this.pending = undefined;
      this.bidBusy = false;
    }
  }
  private async restBid(request: BidRequest) {
    try {
      const response = await this.api.bid(this.id, request);
      this.handleAck(response);
    } catch (e) {
      this.pending = undefined;
      this.bidBusy = false;
      this.liveError = errorText(e);
      if (
        (e as { status?: number })?.status === 0 ||
        ((e as { status?: number })?.status || 0) >= 500
      )
        this.uncertain = request;
      void this.refresh();
    }
  }
  async retryBid() {
    if (!this.uncertain || this.bidBusy) return;
    this.socketBid = false;
    this.pending = this.uncertain;
    this.uncertain = undefined;
    this.bidBusy = true;
    await this.restBid(this.pending);
  }
  async cancel() {
    if (!this.cancelReason.trim()) {
      this.state.error = "Enter the cancellation reason.";
      return;
    }
    if (!await confirmAction("Cancel this scheduled auction?")) return;
    await this.state.act(async () => {
      if (this.admin)
        await this.adminApi.cancelAuction(
          this.id,
          this.cancelReason,
          this.auction?.version,
        );
      else
        await this.api.cancel(
          this.id,
          this.cancelReason,
          this.auction?.version,
        );
      await this.fetch(false);
    }, "Auction cancelled.");
  }
  async finalize() {
    if(this.deliveryDate && this.deliveryDate < this.minDeliveryDate){this.state.error="Delivery date must be after today and auction closure.";return;}
    if (
      !this.buyer ||
      !this.result?.winnerAvailable ||
      !await confirmAction(
        "Confirm the server-selected winner and generate the purchase order?",
      )
    )
      return;
    await this.state.act(async () => {
      this.order = await this.api.finalize(this.id, {
        expectedWinnerQuotationId: this.result?.winnerQuotationId,
        expectedFinalAmount: this.result?.finalAmount,
        expectedDeliveryDate: this.deliveryDate || undefined,
      });
      await this.fetch(false);
    }, "Purchase order generated.");
  }
}
