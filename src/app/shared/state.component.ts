import { Component, EventEmitter, Input, Output } from "@angular/core";
import { PageState } from "../core/page-state";
@Component({
  selector: "app-state",
  standalone: true,
  template: `
    @if (state.error) {
      <div class="alert error" role="alert">
        <span>{{ state.error }}</span>
        @if (retryable) {
          <button type="button" class="link-btn" (click)="retry.emit()">
            Retry
          </button>
        }
      </div>
    }
    @if (state.success) {
      <div class="alert good" role="status">{{ state.success }}</div>
    }
    @if (state.loading) {
      <div class="loading" role="status">
        <span class="spinner"></span> Loading…
      </div>
    }
  `,
})
export class StateComponent {
  @Input({ required: true }) state!: PageState;
  @Input() retryable = false;
  @Output() retry = new EventEmitter<void>();
}
