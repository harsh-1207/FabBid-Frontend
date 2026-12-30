import { Component, inject, OnInit } from "@angular/core";
import { Location } from "@angular/common";
import { ActivatedRoute, Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { ProcurementService } from "../../services/procurement.service";
import { AdminService } from "../../services/admin.service";
import { SessionService } from "../../core/session.service";
import {
  clean,
  PageState,
  requireFile,
  toIso,
  toLocalInput,
} from "../../core/page-state";
import {
  INDUSTRIES,
  Industry,
  RFQ_DOCUMENT_TYPES,
  RfqDocumentType,
} from "../../models/common";
import {
  Rfq,
  RfqDocument,
  RfqItemRequest,
  RfqRequest,
} from "../../models/procurement";

interface PendingDocument {
  type: RfqDocumentType;
  file: File;
}
interface DraftItem extends RfqItemRequest {
  id?: string;
  documents: RfqDocument[];
  pending: PendingDocument[];
  removed: RfqDocument[];
  newType: RfqDocumentType;
}

@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./rfq-editor.component.html",
})
export class RfqEditorComponent implements OnInit {
  state = new PageState();
  private api = inject(ProcurementService);
  private admin = inject(AdminService);
  session = inject(SessionService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private location = inject(Location);

  id = this.route.snapshot.paramMap.get("id");
  rfq?: Rfq;
  industries = INDUSTRIES;
  documentTypes = RFQ_DOCUMENT_TYPES;
  form = {
    title: "",
    description: "",
    industry: (this.session.company()?.industry || "STEEL") as Industry,
    currencyCode: "INR",
    quotationSubmittionDeadline: toLocalInput(
      new Date(Date.now() + 30 * 60000).toISOString(),
    ),
    expectedDeliveryDate: "",
    budgetAmount: null as number | null,
    deliveryLocation: "",
    termsAndConditions: "",
  };
  items: DraftItem[] = [this.blank()];
  removedItems: string[] = [];

  get budget(){return Math.round(this.items.reduce((sum,i)=>sum+(Number(i.quantity)||0)*(Number(i.targetUnitPrice)||0),0)*100)/100;}
  get minDate(){return toLocalInput(new Date(Date.now()+60000).toISOString());}
  get minDelivery(){const d=new Date(this.form.quotationSubmittionDeadline);if(!Number.isFinite(d.getTime()))return "";d.setDate(d.getDate()+1);return toLocalInput(d.toISOString()).slice(0,10);}
  get isAdmin() {
    return this.session.role() === "ADMIN";
  }
  get editable() {
    return !this.id || this.rfq?.rfqStatus === "DRAFT";
  }
  blank(): DraftItem {
    return {
      itemName: "",
      description: "",
      quantity: 1,
      targetUnitPrice: null,
      technicalSpecification: "",
      documents: [],
      pending: [],
      removed: [],
      newType: "TECHNICAL_DRAWING",
    };
  }
  ngOnInit() {
    if (this.id) void this.reload();
  }
  async reload() {
    await this.state.load(() => this.fetch());
  }
  private async fetch() {
    if (!this.id) return;
    const r = await (this.isAdmin
      ? this.admin.rfq(this.id)
      : this.api.rfq(this.id));
    this.rfq = r;
    this.form = {
      title: r.title,
      description: r.description,
      industry: r.industry,
      currencyCode: r.currencyCode,
      quotationSubmittionDeadline: toLocalInput(r.quotationSubmittionDeadline),
      expectedDeliveryDate: r.expectedDeliveryDate || "",
      budgetAmount: r.budgetAmount ?? null,
      deliveryLocation: r.deliveryLocation || "",
      termsAndConditions: r.termsAndConditions || "",
    };
    this.items = (r.items || []).map((x) => ({
      ...this.blank(),
      ...x,
      documents: x.documents || [],
    }));
    if (!this.items.length && !this.isAdmin) this.items = [this.blank()];
    this.removedItems = [];
  }
  addNew() {
    this.items.push(this.blank());
  }
  removeItem(index: number) {
    if (this.items.length <= 1) return;
    const item = this.items[index];
    if (item.id) this.removedItems.push(item.id);
    this.items.splice(index, 1);
  }
  selectFiles(item: DraftItem, event: Event) {
    const input = event.target as HTMLInputElement;
    try {
      const selected = Array.from(input.files || []).map((file) => ({
        type: item.newType,
        file: requireFile(file),
      }));
      item.pending.push(...selected);
      this.state.error = "";
    } catch (e) {
      this.state.error = e instanceof Error ? e.message : "Invalid file.";
    }
    input.value = "";
  }
  removePending(item: DraftItem, index: number) {
    item.pending.splice(index, 1);
  }
  removeDocument(item: DraftItem, doc: RfqDocument) {
    item.removed.push(doc);
    item.documents = item.documents.filter((d) => d.id !== doc.id);
  }
  async download(item: DraftItem, d: RfqDocument) {
    await this.state.act(async () => {
      if (item.id && this.id)
        await this.api.download(
          this.id,
          item.id,
          d.id,
          d.fileMetadata?.name || "document",
        );
    }, "Document downloaded.");
  }
  private body(item: DraftItem): RfqItemRequest {
    if (
      !item.itemName.trim() ||
      !Number.isFinite(item.quantity) ||
      item.quantity <= 0
    )
      throw Error("Every item needs a name and a positive quantity.");
    return {
      itemName: item.itemName,
      description: item.description || undefined,
      quantity: item.quantity,
      targetUnitPrice: item.targetUnitPrice,
      technicalSpecification: item.technicalSpecification || undefined,
    };
  }
  private header(): RfqRequest {
    if (!this.form.title.trim() || !this.form.description.trim())
      throw Error("Title and description are required.");
    const deadline = toIso(this.form.quotationSubmittionDeadline);
    if (Date.parse(deadline) <= Date.now())
      throw Error("Quotation deadline must be in the future.");
    if(!this.form.deliveryLocation.trim()) throw Error("Delivery address is required.");
    if(this.form.expectedDeliveryDate && this.form.expectedDeliveryDate < this.minDelivery) throw Error("Delivery must follow quotation deadline.");
    return {
      ...clean(this.form),
      budgetAmount: this.budget,
      title: this.form.title,
      description: this.form.description,
      industry: this.form.industry,
      currencyCode: this.form.currencyCode,
      quotationSubmittionDeadline: deadline,
      version: this.rfq?.version,
    } as RfqRequest;
  }
  get canPublish() {
    return (
      this.items.length > 0 &&
      this.items.every((i) => i.documents.length + i.pending.length > 0) &&
      this.editable
    );
  }
  async save(publish = false) {
    if (!this.editable) return;
    await this.state.act(
      async () => {
        const header = this.header();
        if (publish && !this.canPublish)
          throw Error(
            "Attach at least one document to every item before submitting.",
          );
        const bodies = this.items.map((i) => this.body(i));
        if (!this.id) {
          // Create the header first; use the returned item IDs to attach documents precisely.
          this.rfq = await this.api.createRfq({ ...header, items: [] });
          this.id = this.rfq.id;
          this.location.replaceState(
            this.session.prefix() + "/rfqs/" + this.id + "/edit",
          );
        } else {
          this.rfq = await (this.isAdmin
            ? this.admin.updateRfq(this.id, header)
            : this.api.updateRfq(this.id, header));
        }
        const id = this.id!;
        if (!this.isAdmin) {
          // Keep each successful change in local state so retries don't re-create items or files.
          while (this.removedItems.length) {
            await this.api.deleteItem(id, this.removedItems[0]);
            this.removedItems.shift();
          }
          for (let i = 0; i < this.items.length; i++) {
            const item = this.items[i];
            if (!item.id) {
              const created = await this.api.addItem(id, bodies[i]);
              item.id = created.id;
            } else await this.api.editItem(id, item.id, bodies[i]);
            while (item.removed.length) {
              await this.api.deleteDocument(id, item.id, item.removed[0].id);
              item.removed.shift();
            }
            while (item.pending.length) {
              const next = item.pending[0];
              const uploaded = await this.api.upload(
                id,
                item.id,
                next.type,
                next.file,
              );
              item.documents.push(uploaded);
              item.pending.shift();
            }
          }
        }
        this.rfq = await (this.isAdmin ? this.admin.rfq(id) : this.api.rfq(id));
        if (publish) {
          if (this.isAdmin)
            await this.admin.changeRfqStatus(
              id,
              "PUBLISHED",
              "Published by administrator",
              this.rfq.version,
            );
          else await this.api.publish(id, this.rfq.version);
        }
        await this.router.navigate([this.session.prefix(), "rfqs", id]);
      },
      publish ? "RFQ submitted." : "RFQ draft saved.",
    );
  }
}
