export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}
export interface Content<T> {
  content: T[];
}
export type Query = Record<
  string,
  string | number | boolean | null | undefined
>;
export interface History {
  id: string;
  previousStatus: string | null;
  newStatus: string;
  action?: string;
  remarks?: string;
  changedBy?: string;
  changedAt: string;
}
export interface FileMetadata {
  name: string;
  contentType: string;
  size: number;
}
export const INDUSTRIES = [
  "STEEL",
  "IRON",
  "ALUMINIUM",
  "COPPER",
  "PLASTICS",
  "RUBBER",
  "TEXTILES",
  "CHEMICALS",
  "ELECTRONICS",
  "MACHINERY",
  "AUTOMOTIVE",
  "CONSTRUCTION_MATERIALS",
  "PACKAGING",
] as const;
export const RFQ_STATUSES = [
  "DRAFT",
  "PUBLISHED",
  "OPEN",
  "CLOSED",
  "CANCELLED",
  "AWARDED",
] as const;
export const QUOTE_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "WITHDRAWN",
  "ACCEPTED",
] as const;
export const AUCTION_STATUSES = [
  "SCHEDULED",
  "LIVE",
  "CLOSED",
  "COMPLETED",
  "CANCELLED",
] as const;
export const ORDER_STATUSES = [
  "ORDER_CREATED",
  "ORDER_ACCEPTED",
  "ORDER_REJECTED",
  "MANUFACTURING_STARTED",
  "READY_FOR_DISPATCH",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
] as const;
export const VERIFICATION_STATUSES = [
  "NOT_SUBMITTED",
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;
export const COMPANY_DOCUMENT_TYPES = [
  "GST_CERTIFICATE",
  "COMPANY_REGISTRATION",
  "ADDRESS_PROOF",
] as const;
export const RFQ_DOCUMENT_TYPES = [
  "TECHNICAL_DRAWING",
  "SPECIFICATION_FILE",
  "TERMS_AND_CONDITIONS",
  "OTHER",
] as const;
export type Industry = (typeof INDUSTRIES)[number];
export type RfqStatus = (typeof RFQ_STATUSES)[number];
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];
export type AuctionStatus = (typeof AUCTION_STATUSES)[number];
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];
export type CompanyDocumentType = (typeof COMPANY_DOCUMENT_TYPES)[number];
export type RfqDocumentType = (typeof RFQ_DOCUMENT_TYPES)[number];
