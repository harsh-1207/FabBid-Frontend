import { Component, Input, Pipe, PipeTransform } from "@angular/core";
@Pipe({ name: "label", standalone: true })
export class LabelPipe implements PipeTransform {
  transform(value: unknown): string {
    return value === "OUT_FOR_DELIVERY"
      ? "Order dispatched"
      : value === "DELIVERED"
        ? "Order delivered"
        : typeof value === "string"
          ? value
              .toLowerCase()
              .replace(/_/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
          : "—";
  }
}
@Component({
  selector: "app-status",
  standalone: true,
  imports: [LabelPipe],
  template: '<span class="badge" [class]="tone">{{ value | label }}</span>',
})
export class StatusComponent {
  @Input() value: string | null | undefined;
  get tone() {
    const v = this.value || "";
    if (
      [
        "APPROVED",
        "ACCEPTED",
        "ACTIVE",
        "DELIVERED",
        "COMPLETED",
        "AWARDED",
        "PASSED",
        "JOINED",
      ].includes(v)
    )
      return "badge success";
    if (
      [
        "REJECTED",
        "CANCELLED",
        "ORDER_REJECTED",
        "FAILED",
        "INACTIVE",
        "WITHDRAWN",
      ].includes(v)
    )
      return "badge danger";
    if (
      [
        "PENDING",
        "NOT_SUBMITTED",
        "ORDER_CREATED",
        "SCHEDULED",
        "ENROLLED",
      ].includes(v)
    )
      return "badge warning";
    if (
      [
        "OPEN",
        "LIVE",
        "SUBMITTED",
        "PUBLISHED",
        "IN_PRODUCTION",
        "MANUFACTURING_STARTED",
        "OUT_FOR_DELIVERY",
        "ORDER_ACCEPTED",
      ].includes(v)
    )
      return "badge info";
    return "badge neutral";
  }
}
