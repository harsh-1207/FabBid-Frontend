import { Injectable, inject } from "@angular/core";
import { ApiService } from "../core/api.service";
import { Content, History, Page, Query } from "../models/common";
import {
  Feedback,
  FeedbackRequest,
  Order,
  OrderAction,
  OrderActionRequest,
  OrderItem,
  Production,
} from "../models/order";
import { SupplierRating } from "../models/procurement";
@Injectable({ providedIn: "root" })
export class OrderService {
  private api = inject(ApiService);
  list(q: Query = {}) {
    return this.api.get<Page<Order>>("/orders", q);
  }
  get(id: string) {
    return this.api.get<Order>("/orders/" + id);
  }
  items(id: string) {
    return this.api.get<Content<OrderItem>>("/orders/" + id + "/items");
  }
  history(id: string) {
    return this.api.get<Content<History>>("/orders/" + id + "/history");
  }
  action(id: string, action: OrderAction, body: OrderActionRequest = {}) {
    return this.api.post<Order>("/orders/" + id + "/" + action, body);
  }
  production(id: string) {
    return this.api.get<{ production: Production | null }>(
      "/orders/" + id + "/production",
    );
  }
  feedback(id: string) {
    return this.api.get<{ feedback: Feedback | null }>(
      "/orders/" + id + "/feedback",
    );
  }
  eligibility(id: string) {
    return this.api.get<{ eligible: boolean; existing: Feedback | null }>(
      "/orders/" + id + "/feedback/eligibility",
    );
  }
  rate(id: string, body: FeedbackRequest, edit: boolean) {
    return edit
      ? this.api.put<Feedback>("/orders/" + id + "/feedback", body)
      : this.api.post<Feedback>("/orders/" + id + "/feedback", body);
  }
  rating(id: string) {
    return this.api.get<SupplierRating>("/orders/" + id + "/supplier-rating");
  }
}
