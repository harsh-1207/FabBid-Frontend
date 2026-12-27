import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import {
  Auction,
  AuctionResult,
  AuctionStanding,
  Bid,
  BidAcknowledgement,
  BidRequest,
  FinalizeAuctionRequest,
  Participant,
  ScheduleAuctionRequest,
  UpdateAuctionRequest,
} from "../models/auction";
import { Page, Query, Content, History } from "../models/common";
import { Order } from "../models/order";
@Injectable({ providedIn: "root" })
export class AuctionService {
  private api = inject(ApiService);
  list(q: Query = {}) {
    return this.api.get<Page<Auction>>("/auctions", q);
  }
  get(id: string) {
    return this.api.get<Auction>("/auctions/" + id);
  }
  create(body: ScheduleAuctionRequest) {
    return this.api.post<Auction>("/auctions", body);
  }
  update(id: string, body: UpdateAuctionRequest) {
    return this.api.put<Auction>("/auctions/" + id, body);
  }
  cancel(id: string, reason: string, version?: number) {
    return this.api.post<Auction>("/auctions/" + id + "/cancel", {
      reason,
      version,
    });
  }
  participants(id: string) {
    return this.api.get<Content<Participant>>(
      "/auctions/" + id + "/participants",
    );
  }
  join(id: string) {
    return this.api.post<Participant>(
      "/auctions/" + id + "/participants/me/join",
    );
  }
  standing(id: string) {
    return this.api.get<AuctionStanding>("/auctions/" + id + "/leaderboard");
  }
  bids(id: string) {
    return this.api.get<Content<Bid>>("/auctions/" + id + "/bids");
  }
  bid(id: string, body: BidRequest) {
    return this.api.post<BidAcknowledgement>("/auctions/" + id + "/bids", body);
  }
  history(id: string) {
    return this.api.get<Content<History>>(
      "/auctions/" + id + "/status-history",
    );
  }
  result(id: string) {
    return this.api.get<AuctionResult>("/auctions/" + id + "/result");
  }
  finalize(id: string, body: FinalizeAuctionRequest) {
    return this.api.post<Order>("/auctions/" + id + "/finalize", body);
  }
  order(id: string) {
    return this.api.get<Order>("/auctions/" + id + "/purchase-order");
  }
  ticket() {
    return this.api.post<{ ticket: string; expiresAt: string }>(
      "/auctions/ws-ticket",
    );
  }
}
