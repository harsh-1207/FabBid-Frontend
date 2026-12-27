import { CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  inject,
  Input,
  OnDestroy,
  ViewChild,
} from "@angular/core";
import { DomSanitizer, SafeResourceUrl } from "@angular/platform-browser";
import { ApiService } from "../core/api.service";
import { errorText } from "../core/page-state";

@Component({
  selector: "app-document-actions",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./document-actions.component.html",
})
export class DocumentActionsComponent implements OnDestroy {
  @Input({ required: true }) path!: string;
  @Input() filename = "document";
  @Input() disabled = false;
  @ViewChild("previewDialog", { static: true })
  dialog!: ElementRef<HTMLDialogElement>;

  private api = inject(ApiService);
  private sanitizer = inject(DomSanitizer);
  private objectUrl?: string;
  private requestId = 0;
  loading = false;
  downloading = false;
  previewError = "";
  downloadError = "";
  imageUrl?: string;
  pdfUrl?: SafeResourceUrl;

  async preview() {
    this.clearPreview();
    const request = ++this.requestId;
    this.previewError = "";
    this.loading = true;
    this.dialog.nativeElement.showModal();
    try {
      const file = await this.api.file(this.path);
      const mime = await this.previewMime(file);
      if (request !== this.requestId) return;
      if (!mime)
        throw new Error(
          "This file cannot be previewed. Please download it instead.",
        );
      this.objectUrl = URL.createObjectURL(new Blob([file], { type: mime }));
      if (mime === "application/pdf") {
        this.pdfUrl = this.sanitizer.bypassSecurityTrustResourceUrl(
          this.objectUrl,
        );
      } else {
        this.imageUrl = this.objectUrl;
      }
    } catch (error) {
      if (request === this.requestId) this.previewError = errorText(error);
    } finally {
      if (request === this.requestId) this.loading = false;
    }
  }

  async download() {
    this.downloading = true;
    this.downloadError = "";
    try {
      await this.api.download(this.path, this.filename);
    } catch (error) {
      this.downloadError = errorText(error);
    } finally {
      this.downloading = false;
    }
  }

  closePreview() {
    this.dialog.nativeElement.close();
    this.clearPreview();
  }

  clearPreview() {
    ++this.requestId;
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = undefined;
    this.imageUrl = undefined;
    this.pdfUrl = undefined;
    this.loading = false;
  }

  private async previewMime(file: Blob): Promise<string | undefined> {
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    if (
      bytes.length >= 5 &&
      String.fromCharCode(...bytes.slice(0, 5)) === "%PDF-"
    )
      return "application/pdf";
    if (
      [137, 80, 78, 71, 13, 10, 26, 10].every((value, i) => bytes[i] === value)
    )
      return "image/png";
    if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255)
      return "image/jpeg";
    return undefined;
  }

  ngOnDestroy() {
    this.clearPreview();
  }
}
