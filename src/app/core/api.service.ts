import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { firstValueFrom } from "rxjs";
import { environment } from "../../environments/environment";
import { Query } from "../models/common";

@Injectable({ providedIn: "root" })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;
  get<T>(path: string, query: Query = {}): Promise<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query))
      if (value !== undefined && value !== null && value !== "")
        params = params.set(key, String(value));
    return firstValueFrom(this.http.get<T>(this.base + path, { params }));
  }
  post<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.post<T>(this.base + path, body));
  }
  put<T>(path: string, body: unknown): Promise<T> {
    return firstValueFrom(this.http.put<T>(this.base + path, body));
  }
  patch<T>(path: string, body: unknown = {}): Promise<T> {
    return firstValueFrom(this.http.patch<T>(this.base + path, body));
  }
  delete(path: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(this.base + path));
  }
  upload<T>(path: string, documentType: string, file: File): Promise<T> {
    const body = new FormData();
    body.append("documentType", documentType);
    body.append("file", file);
    return this.post<T>(path, body);
  }
  async file(path: string): Promise<Blob> {
    const response = await firstValueFrom(
      this.http.get(this.base + path, {
        responseType: "blob",
        observe: "response",
      }),
    );
    if (!response.body) throw new Error("The file was empty.");
    return response.body;
  }
  async download(path: string, filename: string): Promise<void> {
    const url = URL.createObjectURL(await this.file(path));
    const a = document.createElement("a");
    a.href = url;
    a.download = filename || "document";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
