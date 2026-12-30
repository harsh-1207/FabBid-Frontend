import { Component, Input } from "@angular/core";

@Component({
  selector: "app-rating-stars",
  standalone: true,
  template: `
    @if (rating == null) {
      <span class="muted">Not rated</span>
    } @else {
      <span
        class="rating-stars"
        role="img"
        [attr.aria-label]="label"
        [title]="label"
        >★★★★★<span
          class="rating-fill"
          aria-hidden="true"
          [style.width.%]="percent"
          >★★★★★</span
        ></span
      >
    }
  `,
})
export class RatingStarsComponent {
  @Input() rating: number | null | undefined;
  get percent() {
    return Math.min(100, Math.max(0, (this.rating ?? 0) * 20));
  }
  get label() {
    return (this.rating ?? 0).toFixed(1) + " out of 5 stars";
  }
}
