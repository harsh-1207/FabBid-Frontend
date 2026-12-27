import { Auction } from "../models/auction";
import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import {
  Content,
  History,
  Page,
  Query,
  RfqDocumentType,
} from "../models/common";
import {
  Quotation,
  QuotationRequest,
  Rfq,
  RfqDocument,
  RfqItem,
  RfqItemRequest,
  RfqRequest,
  SupplierRating,
  SupplierProfile,
} from "../models/procurement";
@Injectable({ providedIn: "root" })
export class ProcurementService {
  private api = inject(ApiService);
  rfqs(q: Query = {}) {
    return this.api.get<Page<Rfq>>("/rfqs", q);
  }
  rfq(id: string) {
    return this.api.get<Rfq>("/rfqs/" + id);
  }
  createRfq(body: RfqRequest) {
    return this.api.post<Rfq>("/rfqs", body);
  }
  updateRfq(id: string, body: RfqRequest) {
    return this.api.put<Rfq>("/rfqs/" + id, body);
  }
  publish(id: string, version?: number) {
    return this.api.post<Rfq>("/rfqs/" + id + "/publish", { version });
  }
  cancel(id: string, reason: string, version?: number) {
    return this.api.post<Rfq>("/rfqs/" + id + "/cancel", { reason, version });
  }
  history(id: string) {
    return this.api.get<Content<History>>("/rfqs/" + id + "/status-history");
  }
  addItem(id: string, body: RfqItemRequest) {
    return this.api.post<RfqItem>("/rfqs/" + id + "/items", body);
  }
  editItem(id: string, item: string, body: RfqItemRequest) {
    return this.api.put<RfqItem>("/rfqs/" + id + "/items/" + item, body);
  }
  deleteItem(id: string, item: string) {
    return this.api.delete("/rfqs/" + id + "/items/" + item);
  }
  upload(id: string, item: string, type: RfqDocumentType, file: File) {
    return this.api.upload<RfqDocument>(
      "/rfqs/" + id + "/items/" + item + "/documents",
      type,
      file,
    );
  }
  deleteDocument(id: string, item: string, doc: string) {
    return this.api.delete(
      "/rfqs/" + id + "/items/" + item + "/documents/" + doc,
    );
  }
  download(id: string, item: string, doc: string, name: string) {
    return this.api.download(
      "/rfqs/" + id + "/items/" + item + "/documents/" + doc + "/download",
      name,
    );
  }
  quotations(query: Query = {}) {
    return this.api.get<Page<Quotation>>("/quotations", query);
  }
  rfqQuotations(id: string, q: Query = {}) {
    return this.api.get<Page<Quotation>>("/rfqs/" + id + "/quotations", q);
  }
  quotation(id: string) {
    return this.api.get<Quotation>("/quotations/" + id);
  }
  createQuote(rfq: string, body: QuotationRequest) {
    return this.api.post<Quotation>("/rfqs/" + rfq + "/quotations", body);
  }
  editQuote(id: string, body: QuotationRequest) {
    return this.api.put<Quotation>("/quotations/" + id, body);
  }
  quoteAction(
    id: string,
    action: "submit" | "withdraw" | "reject",
    version?: number,
    reason?: string,
  ) {
    return this.api.post<Quotation>("/quotations/" + id + "/" + action, {
      version,
      reason,
    });
  }
  quotationAuction(id: string) {
    return this.api.get<Auction>("/quotations/" + id + "/auction");
  }
  supplierProfile(id: string) {
    return this.api.get<SupplierProfile>(
      "/quotations/" + id + "/supplier-profile",
    );
  }
  updateDeadline(
    id: string,
    quotationSubmittionDeadline: string,
    version?: number,
  ) {
    return this.api.patch<Rfq>("/rfqs/" + id + "/deadline", {
      quotationSubmittionDeadline,
      version,
    });
  }
  rating(id: string) {
    return this.api.get<SupplierRating>(
      "/quotations/" + id + "/supplier-rating",
    );
  }
}
