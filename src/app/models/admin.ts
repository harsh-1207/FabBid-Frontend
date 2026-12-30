export interface Dashboard {
  companies: Record<string, number>;
  companyVerification: Record<string, number>;
  rfqs: Record<string, number>;
  quotations: Record<string, number>;
  auctions: Record<string, number>;
  orders: Record<string, number>;
}
