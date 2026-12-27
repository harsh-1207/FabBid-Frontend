import { NgModule } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { RouterModule } from "@angular/router";
import { LabelPipe, StatusComponent } from "./status.component";
import { StateComponent } from "./state.component";
import { PaginationComponent } from "./pagination.component";
import { HistoryComponent } from "./history.component";
import { DocumentActionsComponent } from "./document-actions.component";
import { RatingStarsComponent } from "./rating-stars.component";
@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    LabelPipe,
    StatusComponent,
    StateComponent,
    PaginationComponent,
    HistoryComponent,
    DocumentActionsComponent,
    RatingStarsComponent,
  ],
  exports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    RouterModule,
    LabelPipe,
    StatusComponent,
    StateComponent,
    PaginationComponent,
    HistoryComponent,
    DocumentActionsComponent,
    RatingStarsComponent,
  ],
})
export class SharedModule {}
