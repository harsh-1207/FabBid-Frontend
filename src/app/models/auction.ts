import { AuctionStatus } from "./common";
export interface ScheduleAuctionRequest {
  rfqId: string;
  startTime: string;
  endTime: string;
  minimumDecrement: number;
  remarks?: string;
}
export interface UpdateAuctionRequest extends Omit<
  ScheduleAuctionRequest,
  "rfqId"
> {
  version?: number;
}
export interface Auction extends ScheduleAuctionRequest {
  id: string;
  auctionNumber: string;
  currencyCode: string;
  auctionStatus: AuctionStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  serverTime?: string;
  standing?: AuctionStanding;
  participation?: Participant | null;
}
export interface Participant {
  auctionId: string;
  supplierCompanyId: string;
  enrolledAt: string;
  participantStatus: "ENROLLED" | "JOINED";
  supplierName?: string;
}
export interface StandingRow {
  rank: number;
  supplier?: string;
  supplierName?: string;
  supplierCompanyId?: string;
  quotationId?: string;
  originalAmount?: number;
  amount: number;
  own?: boolean;
}
export interface AuctionStanding {
  content: StandingRow[];
  ownRank: number | null;
  ownAmount: number | null;
  bestAmount: number | null;
  nextMaximumAmount: number | null;
  participantCount: number | null;
}
export interface Bid {
  id: string;
  auctionId: string;
  supplierCompanyId: string;
  amount: number;
  submittedAt: string;
  isValid: boolean;
  rejectionReason?: string;
  idempotencyKey: string;
}
export interface BidRequest {
  amount: number;
  idempotencyKey: string;
}
export interface BidAcknowledgement {
  bidId?: string;
  auctionId: string;
  accepted: boolean;
  amount?: number;
  submittedAt?: string;
  idempotencyKey?: string;
  currentBestAmount?: number;
  nextMaximumAmount?: number;
  rejectionReason?: string;
  message?: string;
}
export interface AuctionResult {
  auctionId: string;
  rfqId?: string;
  winnerAvailable: boolean;
  won?: boolean;
  winnerCompanyId?: string;
  winnerQuotationId?: string;
  winningBidId?: string;
  finalAmount?: number;
  originalAmount?: number;
  currencyCode?: string;
}
export interface AuctionEvent {
  type: string;
  auctionId: string;
  auctionStatus: AuctionStatus;
  timestamp: string;
}
export interface FinalizeAuctionRequest {
  expectedWinnerQuotationId?: string;
  expectedFinalAmount?: number;
  deliveryAddress?: string;
  expectedDeliveryDate?: string;
}
