import { Component, EventEmitter, Input, Output } from "@angular/core";
import { Page } from "../models/common";
@Component({
  selector: "app-pagination",
  standalone: true,
  template: `
    @if (data) {
      <div class="pagination">
        <span>{{ data.totalElements }} records</span>
        <div>
          <button
            class="small secondary"
            [disabled]="data.page === 0"
            (click)="change.emit(data.page - 1)"
          >
            Previous</button
          ><span
            >Page {{ data.totalPages === 0 ? 0 : data.page + 1 }} of
            {{ data.totalPages }}</span
          ><button
            class="small secondary"
            [disabled]="data.page + 1 >= data.totalPages"
            (click)="change.emit(data.page + 1)"
          >
            Next
          </button>
        </div>
      </div>
    }
  `,
})
export class PaginationComponent {
  @Input() data?: Page<unknown>;
  @Output() change = new EventEmitter<number>();
}
