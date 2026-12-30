import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import { Dashboard } from "../models/admin";
import { Company, CompanyDocument } from "../models/identity";
import {
  Auction,
  AuctionResult,
  AuctionStanding,
  Bid,
  Participant,
  UpdateAuctionRequest,
} from "../models/auction";
import {
  Content,
  History,
  Page,
  Query,
  QuoteStatus,
  RfqStatus,
} from "../models/common";
import { Quotation, Rfq, RfqItem, RfqRequest } from "../models/procurement";
import { Feedback, Order, OrderItem, Production } from "../models/order";
@Injectable({ providedIn: "root" })
export class AdminService {
  private api = inject(ApiService);
  dashboard() {
    return this.api.get<Dashboard>("/admin/dashboard");
  }
  companies(q: Query = {}) {
    return this.api.get<Page<Company>>("/admin/companies", q);
  }
  company(id: string) {
    return this.api.get<Company>("/admin/companies/" + id);
  }
  companyDocuments(id: string) {
    return this.api.get<Content<CompanyDocument>>(
      "/admin/companies/" + id + "/documents",
    );
  }
  companyHistory(id: string) {
    return this.api.get<Content<History>>(
      "/admin/companies/" + id + "/verification-history",
    );
  }
  review(
    id: string,
    doc: string,
    status: "ACCEPTED" | "REJECTED",
    remarks: string,
    version?: number,
  ) {
    return this.api.post<CompanyDocument>(
      "/admin/companies/" + id + "/documents/" + doc + "/review",
      { status, remarks, reason: remarks, version },
    );
  }
  download(id: string, doc: string, name: string) {
    return this.api.download(
      "/admin/companies/" + id + "/documents/" + doc + "/download",
      name,
    );
  }
  companyDecision(
    id: string,
    action: "approve" | "reject" | "activate" | "deactivate",
    reason: string,
    version?: number,
  ) {
    return this.api.post<Company>("/admin/companies/" + id + "/" + action, {
      reason,
      remarks: reason,
      version,
    });
  }
  rfqs(q: Query = {}) {
    return this.api.get<Page<Rfq>>("/admin/rfqs", q);
  }
  rfq(id: string) {
    return this.api.get<Rfq>("/admin/rfqs/" + id);
  }
  rfqItems(id: string) {
    return this.api.get<Content<RfqItem>>("/admin/rfqs/" + id + "/items");
  }
  rfqHistory(id: string) {
    return this.api.get<Content<History>>(
      "/admin/rfqs/" + id + "/status-history",
    );
  }
  updateRfq(id: string, body: RfqRequest) {
    return this.api.put<Rfq>("/admin/rfqs/" + id, body);
  }
  changeRfqStatus(
    id: string,
    status: RfqStatus,
    reason: string,
    version?: number,
  ) {
    return this.api.patch<Rfq>("/admin/rfqs/" + id + "/status", {
      status,
      reason,
      version,
    });
  }
  quotations(q: Query = {}) {
    return this.api.get<Page<Quotation>>("/admin/quotations", q);
  }
  quotation(id: string) {
    return this.api.get<Quotation>("/admin/quotations/" + id);
  }
  changeQuoteStatus(
    id: string,
    status: QuoteStatus,
    reason: string,
    version?: number,
  ) {
    return this.api.patch<Quotation>("/admin/quotations/" + id + "/status", {
      status,
      reason,
      version,
    });
  }
  auctions(q: Query = {}) {
    return this.api.get<Page<Auction>>("/admin/auctions", q);
  }
  auction(id: string) {
    return this.api.get<Auction>("/admin/auctions/" + id);
  }
  participants(id: string) {
    return this.api.get<Content<Participant>>(
      "/admin/auctions/" + id + "/participants",
    );
  }
  bids(id: string) {
    return this.api.get<Content<Bid>>("/admin/auctions/" + id + "/bids");
  }
  standing(id: string) {
    return this.api.get<AuctionStanding>(
      "/admin/auctions/" + id + "/leaderboard",
    );
  }
  auctionHistory(id: string) {
    return this.api.get<Content<History>>(
      "/admin/auctions/" + id + "/status-history",
    );
  }
  auctionResult(id: string) {
    return this.api.get<AuctionResult>("/admin/auctions/" + id + "/result");
  }
  updateAuction(id: string, body: UpdateAuctionRequest) {
    return this.api.put<Auction>("/admin/auctions/" + id, body);
  }
  cancelAuction(id: string, reason: string, version?: number) {
    return this.api.post<Auction>("/admin/auctions/" + id + "/cancel", {
      reason,
      version,
    });
  }
  orders(q: Query = {}) {
    return this.api.get<Page<Order>>("/admin/orders", q);
  }
  order(id: string) {
    return this.api.get<Order>("/admin/orders/" + id);
  }
  orderItems(id: string) {
    return this.api.get<Content<OrderItem>>("/admin/orders/" + id + "/items");
  }
  orderHistory(id: string) {
    return this.api.get<Content<History>>("/admin/orders/" + id + "/history");
  }
  production(id: string) {
    return this.api.get<{ production: Production | null }>(
      "/admin/orders/" + id + "/production",
    );
  }
  feedback(id: string) {
    return this.api.get<{ feedback: Feedback | null }>(
      "/admin/orders/" + id + "/feedback",
    );
  }
  moderate(id: string, status: "ACTIVE" | "INACTIVE", reason: string) {
    return this.api.post<Feedback>(
      "/admin/orders/" + id + "/feedback/moderate",
      { status, reason },
    );
  }
}
