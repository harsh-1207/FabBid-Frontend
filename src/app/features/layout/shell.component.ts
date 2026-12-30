import {confirmAction} from "../../core/confirm-action";
import {
  Component,
  inject,
  OnInit,
  OnDestroy,
  HostListener,
} from "@angular/core";
import { Router, NavigationEnd } from "@angular/router";
import { SharedModule } from "../../shared/shared.module";
import { SessionService } from "../../core/session.service";
import { AuthService } from "../../services/auth.service";
import { IdentityService } from "../../services/identity.service";
import { filter, Subscription } from "rxjs";
interface Nav {
  text: string;
  path: string;
  icon: string;
  business?: boolean;
}
@Component({
  standalone: true,
  imports: [SharedModule],
  templateUrl: "./shell.component.html",
})
export class ShellComponent implements OnInit, OnDestroy {
  session = inject(SessionService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private identity = inject(IdentityService);
  mobile = false;
  menuOpen = false;
  unread = 0;
  get initials() {
    return (this.session.company()?.companyName || "FabBid")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("");
  }
  @HostListener("document:click", ["$event"]) outside(event: MouseEvent) {
    if (
      this.menuOpen &&
      !(event.target as HTMLElement)?.closest(".account-menu")
    )
      this.menuOpen = false;
  }
  @HostListener("document:keydown.escape") closeMenu() {
    this.menuOpen = false;
  }
  timer?: ReturnType<typeof setInterval>;
  subscription?: Subscription;
  notificationSubscription?: Subscription;
  get nav(): Nav[] {
    const admin = this.session.role() === "ADMIN",
      buyer = this.session.role() === "BUYER";
    if (admin)
      return [
        { text: "Dashboard", path: "dashboard", icon: "▦" },
        { text: "Companies", path: "companies", icon: "▤" },
        { text: "RFQs", path: "rfqs", icon: "▧" },
        { text: "Quotations", path: "quotations", icon: "≡" },
        { text: "Auctions", path: "auctions", icon: "◈" },
        { text: "Orders", path: "orders", icon: "▣" },
      ];
    return [
      { text: this.session.approved()?"Dashboard":"Welcome", path: this.session.approved()?"dashboard":"welcome", icon: "▦" },
      {
        text: buyer ? "My RFQs" : "Available RFQs",
        path: "rfqs",
        icon: "▧",
        business: true,
      },
      {
        text: buyer ? "Received quotations" : "My quotations",
        path: "quotations",
        icon: "≡",
        business: true,
      },
      { text: "Auctions", path: "auctions", icon: "◈", business: true },
      { text: "Orders", path: "orders", icon: "▣", business: true },
    ].filter((n) => !n.business || this.session.approved());
  }
  ngOnInit() {
    this.notificationSubscription = this.identity.notificationChanges.subscribe(
      () => void this.refreshUnread(),
    );
    void this.refreshUnread();
    this.timer = setInterval(() => void this.refreshUnread(), 12000);
    this.subscription = this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => {
        this.mobile = false;
        this.menuOpen = false;
        void this.refreshUnread();
      });
  }
  ngOnDestroy() {
    clearInterval(this.timer);
    this.subscription?.unsubscribe();
    this.notificationSubscription?.unsubscribe();
  }
  async refreshUnread() {
    try {
      this.unread = (await this.identity.unread()).unreadCount;
    } catch {
      /* Inbox has its own error state. */
    }
  }
  async logout() {
    if(!(await confirmAction("Sign out of FabBid?")))return;
    try {
      await this.auth.logout();
    } catch {
    } finally {
      await this.router.navigate(["/login"]);
    }
  }
}
