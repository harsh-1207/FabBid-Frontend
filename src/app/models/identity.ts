import {
  CompanyDocumentType,
  FileMetadata,
  Industry,
  VerificationStatus,
} from "./common";
export type Role = "BUYER" | "SUPPLIER" | "ADMIN";
export interface CompanySummary {
  id: string;
  companyName: string;
  companyRole: Role;
  industry: Industry | null;
  status: "ACTIVE" | "INACTIVE";
  verificationStatus: VerificationStatus;
  emailVerified: boolean;
}
export interface Company extends CompanySummary {
  gstNumber?: string | null;
  registrationNumber?: string | null;
  website?: string | null;
  email: string;
  contactNumber?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  stateName?: string | null;
  postalCode?: string | null;
  country?: string | null;
  lastLoginAt?: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}
export interface LoginRequest {
  email: string;
  password: string;
}
export interface LoginResponse {
  accessToken: string;
  refreshToken?: string;
  tokenType: string;
  expiresIn: number;
  company: CompanySummary;
}
export interface RegisterRequest extends LoginRequest {
  companyName: string;
  companyRole: "BUYER" | "SUPPLIER";
  industry: Industry;
  gstNumber: string;
  registrationNumber: string;
  website?: string;
  contactNumber?: string;
  addressLine1?: string;
  addressLine2?: string;
  city?: string;
  stateName?: string;
  postalCode?: string;
  country?: string;
}
export interface RegistrationResponse {
  companyId: string;
  companyName: string;
  companyRole: Role;
  status: string;
  verificationStatus: VerificationStatus;
  nextStep: string;
}
export type CompanyUpdate = Partial<
  Omit<RegisterRequest, "companyRole" | "password" | "email">
> & { version?: number };
export interface CompanyDocument {
  id: string;
  companyId: string;
  documentType: CompanyDocumentType;
  fileMetadata: FileMetadata | null;
  documentStatus: "PENDING" | "ACCEPTED" | "REJECTED";
  uploadedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  reviewRemarks?: string;
  version: number;
}
export interface Verification {
  verificationStatus: VerificationStatus;
  documents: CompanyDocument[];
}
export interface Notification {
  id: string;
  companyId: string;
  title: string;
  message: string;
  referenceModule:
    | "COMPANY"
    | "DOCUMENT"
    | "RFQ"
    | "QUOTATION"
    | "AUCTION"
    | "ORDER";
  referenceId: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
}
