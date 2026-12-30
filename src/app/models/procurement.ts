import { CompanySummary } from "./identity";
import {
  FileMetadata,
  Industry,
  RfqStatus,
  RfqDocumentType,
  QuoteStatus,
} from "./common";
export interface RfqItemRequest {
  itemName: string;
  description?: string;
  quantity: number;
  targetUnitPrice?: number | null;
  technicalSpecification?: string;
}
export interface RfqRequest {
  title: string;
  description: string;
  industry: Industry;
  currencyCode: string;
  quotationSubmittionDeadline: string;
  expectedDeliveryDate?: string;
  budgetAmount?: number | null;
  deliveryLocation?: string;
  termsAndConditions?: string;
  items?: RfqItemRequest[];
  version?: number;
}
export interface RfqDocument {
  id: string;
  rfqItemId: string;
  documentType: RfqDocumentType;
  fileMetadata: FileMetadata | null;
  uploadedAt: string;
}
export interface RfqItem extends RfqItemRequest {
  id: string;
  rfqId: string;
  documents?: RfqDocument[];
  createdAt: string;
  updatedAt: string;
}
export interface Rfq extends Omit<RfqRequest, "items" | "version"> {
  id: string;
  rfqNumber: string;
  buyerCompanyId: string;
  rfqStatus: RfqStatus;
  publishedAt?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  items?: RfqItem[];
}
export interface QuotationItemRequest {
  rfqItemId: string;
  unitPrice: number;
  leadTimeDays?: number | null;
  remarks?: string;
}
export interface QuotationRequest {
  remarks?: string;
  items: QuotationItemRequest[];
  version?: number;
}
export interface QuotationLine extends QuotationItemRequest {
  id: string;
  quotationId: string;
  quantity: number;
  lineTotal: number;
  itemName: string;
  description?: string;
}
export interface Quotation {
  id: string;
  quoteNumber: string;
  rfqId: string;
  supplierCompanyId: string;
  quotationStatus: QuoteStatus;
  remarks?: string;
  version: number;
  submittedAt?: string;
  updatedAt: string;
  items: QuotationLine[];
  total: number;
}
export interface SupplierRating {
  count: number;
  averageOverall: number | null;
  averageProductQuality?: number | null;
  averageDeliveryTimeliness?: number | null;
  averageCommunication?: number | null;
  averageServiceEfficiency?: number | null;
}

export interface SupplierProfile {
  company: CompanySummary & {
    website?: string;
    email?: string;
    contactNumber?: string;
    city?: string;
    stateName?: string;
    country?: string;
  };
  rating: SupplierRating;
}
