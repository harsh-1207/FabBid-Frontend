import { OrderStatus } from "./common";
export interface OrderItem {
  id: string;
  purchaseOrderId: string;
  rfqItemId: string;
  itemName: string;
  description?: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}
export interface Production {
  id: string;
  purchaseOrderId: string;
  productionStatus: string;
  expectedCompletionDate?: string;
  actualCompletionDate?: string;
  remarks?: string;
  updatedAt: string;
}
export interface Order {
  id: string;
  poNumber: string;
  buyerCompanyId: string;
  supplierCompanyId: string;
  rfqId: string;
  quotationId: string;
  auctionId: string;
  orderDate: string;
  expectedDeliveryDate?: string;
  deliveryAddress?: string;
  totalValue: number;
  currencyCode: string;
  orderStatus: OrderStatus;
  version: number;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
  production?: Production | null;
  responseDeadline?: string;
}
export interface FeedbackRequest {
  productQualityRating: number;
  deliveryTimelinessRating: number;
  communicationRating: number;
  serviceEfficiencyRating: number;
  comments?: string;
}
export interface Feedback extends FeedbackRequest {
  id: string;
  purchaseOrderId: string;
  buyerCompanyId: string;
  supplierCompanyId: string;
  overallRating: number;
  status: "ACTIVE" | "INACTIVE";
  submittedAt: string;
  updatedAt: string;
}
export type OrderAction =
  | "accept"
  | "reject"
  | "cancel"
  | "start-production"
  | "ready-for-dispatch"
  | "dispatch"
  | "confirm-delivery";
export interface OrderActionRequest {
  version?: number;
  remarks?: string;
  reason?: string;
  expectedCompletionDate?: string;
}
