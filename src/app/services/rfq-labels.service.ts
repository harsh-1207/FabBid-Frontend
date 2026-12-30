import { Injectable, inject } from "@angular/core";
import { Rfq } from "../models/procurement";
import { ProcurementService } from "./procurement.service";

export type RfqLabel = Pick<Rfq, "title" | "rfqNumber">;

@Injectable({ providedIn: "root" })
export class RfqLabelsService {
  private procurement = inject(ProcurementService);

  async lookup(
    ids: string[],
    known: Rfq[] = [],
  ): Promise<Record<string, RfqLabel | undefined>> {
    const labels: Record<string, RfqLabel | undefined> = {};
    for (const rfq of known) {
      labels[rfq.id] = { title: rfq.title, rfqNumber: rfq.rfqNumber };
    }
    await Promise.all(
      [...new Set(ids)]
        .filter((id) => !labels[id])
        .map(async (id) => {
          try {
            const rfq = await this.procurement.rfq(id);
            labels[id] = { title: rfq.title, rfqNumber: rfq.rfqNumber };
          } catch {
            labels[id] = { title: "RFQ unavailable", rfqNumber: id };
          }
        }),
    );
    return labels;
  }
}
