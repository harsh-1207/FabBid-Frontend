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
  deliveryAddress = "";
  deliveryDate = "";
  private tickTimer?: ReturnType<typeof setInterval>;
  private pollTimer?: ReturnType<typeof setInterval>;
  private ackTimer?: ReturnType<typeof setTimeout>;
  private refreshing = false;
  private destroyed = false;
  private socketStarted = false;
  private socketBid = false;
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
      this.amount <= this.maxBid
    );
  }
  ngOnInit() {
    void this.reload();
    this.tickTimer = setInterval(() => {
      this.clock = Date.now() + this.offset;
    }, 1000);
    this.pollTimer = setInterval(() => {
      if (this.active || (this.finished && !this.result)) void this.refresh();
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
    this.standing = a.standing;
    if (!this.rfq || initial) {
      this.rfq = await (this.admin
        ? this.adminApi.rfq(a.rfqId)
        : this.procurement.rfq(a.rfqId));
      if (initial) {
        this.deliveryAddress = this.rfq.deliveryLocation || "";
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
    this.standing = standing;
    this.bids = bids.content;
    this.participants = participants.content;
    this.history = history.content;
    this.lastUpdated = new Date();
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
    if (!confirm("Cancel this scheduled auction?")) return;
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
    if (
      !this.buyer ||
      !this.result?.winnerAvailable ||
      !confirm(
        "Confirm the server-selected winner and generate the purchase order?",
      )
    )
      return;
    await this.state.act(async () => {
      this.order = await this.api.finalize(this.id, {
        expectedWinnerQuotationId: this.result?.winnerQuotationId,
        expectedFinalAmount: this.result?.finalAmount,
        deliveryAddress: this.deliveryAddress || undefined,
        expectedDeliveryDate: this.deliveryDate || undefined,
      });
      await this.fetch(false);
    }, "Purchase order generated.");
  }
}
