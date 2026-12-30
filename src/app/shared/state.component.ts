import { Component, EventEmitter, Input, Output } from "@angular/core";
import { PageState } from "../core/page-state";
@Component({
  selector: "app-state",
  standalone: true,
  template: `
    @if (state.loading || state.saving) {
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
