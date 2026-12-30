import {confirmAction} from "../../core/confirm-action";
import { Component, inject, OnInit, OnDestroy } from "@angular/core";
import { Router } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { IdentityService } from "../../services/identity.service";
import { SessionService } from "../../core/session.service";
import { PageState } from "../../core/page-state";
import { Page } from "../../models/common";
import { Notification } from "../../models/identity";
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./notifications.component.html",
})
export class NotificationsComponent implements OnInit, OnDestroy {
  state = new PageState();
  private api = inject(IdentityService);
  session = inject(SessionService);
  private router = inject(Router);
  data?: Page<Notification>;
  unread = false;
  private timer?: ReturnType<typeof setInterval>;
  ngOnInit() {
    void this.reload();
    this.timer=setInterval(()=>{if(!this.state.loading&&!this.state.saving)void this.reload(this.data?.page || 0);},12000);
  }
  ngOnDestroy(){clearInterval(this.timer);}
  async reload(page = 0) {
    await this.state.load(async () => {
      this.data = await this.api.notifications({
        unread: this.unread,
        page,
        size: 20,
      });
    });
  }
  async read(n: Notification) {
    await this.state.act(async () => {
      await this.api.read(n.id);
      await this.reload(this.data?.page);
    }, "Notification marked as read.");
  }
  async open(n: Notification) {
    const path = this.link(n);
    if (!n.isRead)
      await this.state.act(async () => {
        await this.api.read(n.id);
        n.isRead = true;
      }, "Notification marked as read.");
    if (path) await this.router.navigateByUrl(path);
    else await this.reload(this.data?.page);
  }
  async remove(n: Notification) {
    if (!await confirmAction("Delete this notification?")) return;
    await this.state.act(async () => {
      await this.api.deleteNotification(n.id);
      await this.reload(
        this.data?.content.length === 1
          ? Math.max(0, (this.data.page || 0) - 1)
          : this.data?.page,
      );
    }, "Notification deleted.");
  }
  async all() {
    await this.state.act(async () => {
      await this.api.readAll();
      await this.reload();
    }, "All notifications marked as read.");
  }
  link(n: Notification): string | null {
    const p = this.session.prefix();
    if (n.referenceModule === "COMPANY")
      return this.session.role() === "ADMIN"
        ? p + "/companies/" + n.referenceId
        : p + "/profile";
    if (n.referenceModule === "DOCUMENT")
      return this.session.role() === "ADMIN"
        ? p + "/companies"
        : p + "/profile";
    if (!this.session.approved()) return null;
    const routes = {
      RFQ: "rfqs",
      QUOTATION: "quotations",
      AUCTION: "auctions",
      ORDER: "orders",
    } as const;
    return p + "/" + routes[n.referenceModule] + "/" + n.referenceId;
  }
}
