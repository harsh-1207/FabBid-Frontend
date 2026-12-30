import { toast } from "./toast";
import { HttpErrorResponse } from "@angular/common/http";
export function errorText(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0)
      return "Cannot reach the API gateway. Check that the backend is running on localhost:8080.";
    if (error.status === 503 || error.status === 502 || error.status === 504)
      return "A backend service is unavailable. Check Eureka and the service consoles, then retry.";
    if (
      error.error &&
      typeof error.error === "object" &&
      typeof error.error.message === "string"
    )
      return error.error.message;
    if (
      error.error &&
      typeof error.error === "object" &&
      typeof error.error.error === "string"
    )
      return error.error.error;
    if (error.status === 401) return "Invalid credentials or expired session.";
    if (error.status === 403)
      return "This action is not permitted for your account.";
    if (error.status === 404) return "The requested record is not available.";
    if (error.status === 409)
      return "The record has changed or this action is not allowed in its current status. Refresh and retry.";
    return "Request failed (HTTP " + error.status + ").";
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please retry.";
}
export class PageState {
  loading = false;
  saving = false;
  private errorValue = ""; private successValue = "";
  get error(){return this.errorValue;} set error(v:string){this.errorValue=v;if(v)toast(v,"error");}
  get success(){return this.successValue;} set success(v:string){this.successValue=v;if(v)toast(v,"success");}
  async load(work: () => Promise<void>) {
    this.loading = true;
    this.error = "";
    try {
      await work();
    } catch (e) {
      this.error = errorText(e);
    } finally {
      this.loading = false;
    }
  }
  async act(work: () => Promise<void>, message = "Saved successfully.") {
    if (this.saving) return;
    this.saving = true;
    this.error = "";
    this.success = "";
    try {
      await work();
      this.success = message;
    } catch (e) {
      this.error = errorText(e);
    } finally {
      this.saving = false;
    }
  }
  clear() {
    this.error = "";
    this.success = "";
  }
}
export function toLocalInput(iso?: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return "";
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function toIso(value: string) {
  if (!value || !Number.isFinite(new Date(value).getTime()))
    throw new Error("Enter a valid date and time.");
  return new Date(value).toISOString();
}
export function clean<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(value).filter(
      ([, v]) => v !== "" && v !== undefined && v !== null,
    ),
  ) as Partial<T>;
}
export function requireFile(file: File | null) {
  if (!file) throw new Error("Choose a file.");
  if (file.size === 0 || file.size > 10 * 1024 * 1024)
    throw new Error("Choose a non-empty file up to 10 MB.");
  if (!/\.(pdf|png|jpe?g)$/i.test(file.name))
    throw new Error("Only PDF, PNG and JPEG files are accepted.");
  return file;
}
