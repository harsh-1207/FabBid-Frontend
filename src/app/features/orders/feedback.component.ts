import { Component, inject, OnInit } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { OrderService } from "../../services/order.service";
import { FeedbackRequest, Order } from "../../models/order";
import { PageState } from "../../core/page-state";

@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./feedback.component.html",
})
export class FeedbackComponent implements OnInit {
  state = new PageState();
  private api = inject(OrderService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  id = this.route.snapshot.paramMap.get("id")!;
  order?: Order;
  eligible = false;
  editing = false;
  form: FeedbackRequest = {
    productQualityRating: 0,
    deliveryTimelinessRating: 0,
    communicationRating: 0,
    serviceEfficiencyRating: 0,
    comments: "",
  };
  ratings: [keyof Omit<FeedbackRequest, "comments">, string][] = [
    ["productQualityRating", "Product quality"],
    ["deliveryTimelinessRating", "Delivery timeliness"],
    ["communicationRating", "Communication"],
    ["serviceEfficiencyRating", "Service efficiency"],
  ];
  get valid() {
    return this.ratings.every(
      ([key]) => this.form[key] >= 1 && this.form[key] <= 5,
    );
  }
  get average() {
    return this.ratings.reduce((sum, [key]) => sum + this.form[key], 0) / 4;
  }
  ngOnInit() {
    void this.reload();
  }
  async reload() {
    await this.state.load(async () => {
      const [o, e] = await Promise.all([
        this.api.get(this.id),
        this.api.eligibility(this.id),
      ]);
      this.order = o;
      this.eligible = e.eligible && o.orderStatus === "DELIVERED";
      this.editing = !!e.existing;
      if (e.existing) {
        const f = e.existing;
        this.form = {
          productQualityRating: f.productQualityRating,
          deliveryTimelinessRating: f.deliveryTimelinessRating,
          communicationRating: f.communicationRating,
          serviceEfficiencyRating: f.serviceEfficiencyRating,
          comments: f.comments || "",
        };
      }
    });
  }
  async submit() {
    await this.state.act(async () => {
      if (!this.eligible || !this.valid)
        throw Error("Choose a rating from 1 to 5 for every category.");
      await this.api.rate(this.id, this.form, this.editing);
      await this.router.navigate(["/buyer/orders", this.id]);
    }, "Feedback submitted.");
  }
}
