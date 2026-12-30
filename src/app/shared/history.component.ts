import { Component, Input } from "@angular/core";
import { CommonModule } from "@angular/common";
import { History } from "../models/common";
import { LabelPipe, StatusComponent } from "./status.component";
@Component({
  selector: "app-history",
  standalone: true,
  imports: [CommonModule, StatusComponent, LabelPipe],
  template: ` <div class="timeline">
    @for (row of rows; track row.id) {
      <div class="timeline-entry">
        <span class="timeline-dot"></span>
        <div>
          <app-status [value]="row.newStatus"></app-status>
          @if (row.action) {
            <strong>{{ row.action | label }}</strong>
          }
          <div class="muted">{{ row.changedAt | date: "medium" }}</div>
          @if (row.remarks) {
            <p>{{ row.remarks }}</p>
          }
        </div>
      </div>
    } @empty {
      <div class="empty compact">No status history yet.</div>
    }
  </div>`,
})
export class HistoryComponent {
  @Input() rows: History[] = [];
}
