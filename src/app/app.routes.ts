import { Routes, Route } from "@angular/router";
import {
  approvedGuard,
  availableGuard,
  homeGuard,
  roleGuard,
  signedInGuard,
} from "./core/guards";
import { Role } from "./models/identity";
const dashboard = () =>
  import("./features/dashboard/dashboard.component").then(
    (m) => m.DashboardComponent,
  );
const profile = () =>
  import("./features/profile/profile.component").then(
    (m) => m.ProfileComponent,
  );
const notifications = () =>
  import("./features/notifications/notifications.component").then(
    (m) => m.NotificationsComponent,
  );
const rfqs = () =>
  import("./features/rfqs/rfq-list.component").then((m) => m.RfqListComponent);
const rfq = () =>
  import("./features/rfqs/rfq-detail.component").then(
    (m) => m.RfqDetailComponent,
  );
const rfqEdit = () =>
  import("./features/rfqs/rfq-editor.component").then(
    (m) => m.RfqEditorComponent,
  );
const quotations = () =>
  import("./features/quotations/quotation-list.component").then(
    (m) => m.QuotationListComponent,
  );
const quote = () =>
  import("./features/quotations/quotation-detail.component").then(
    (m) => m.QuotationDetailComponent,
  );
const quoteEdit = () =>
  import("./features/quotations/quotation-editor.component").then(
    (m) => m.QuotationEditorComponent,
  );
const auctions = () =>
  import("./features/auctions/auction-list.component").then(
    (m) => m.AuctionListComponent,
  );
const auction = () =>
  import("./features/auctions/auction-detail.component").then(
    (m) => m.AuctionDetailComponent,
  );
const auctionEdit = () =>
  import("./features/auctions/auction-editor.component").then(
    (m) => m.AuctionEditorComponent,
  );
const orders = () =>
  import("./features/orders/order-list.component").then(
    (m) => m.OrderListComponent,
  );
const order = () =>
  import("./features/orders/order-detail.component").then(
    (m) => m.OrderDetailComponent,
  );
const error = () =>
  import("./features/layout/error.component").then((m) => m.ErrorComponent);
function business(path: string, loadComponent: Route["loadComponent"]): Route {
  return { path, loadComponent, canActivate: [approvedGuard,availableGuard] };
}
function workspace(role: Role): Route {
  const admin = role === "ADMIN",
    buyer = role === "BUYER",
    supplier = role === "SUPPLIER";
  const children: Routes = [
    { path: "", redirectTo: "dashboard", pathMatch: "full" },
    { path: "dashboard", loadComponent: dashboard, canActivate: [approvedGuard,availableGuard] },
    { path: "welcome", loadComponent: () => import("./features/layout/public-pages.component").then(m=>m.WelcomeComponent) },
    { path: "profile", loadComponent: profile,canActivate:[availableGuard] },
    { path: "notifications", loadComponent: notifications,canActivate:[availableGuard] },
    ...(admin
      ? [
          {
            path: "companies",
            loadComponent: () =>
              import("./features/admin/company-list.component").then(
                (m) => m.CompanyListComponent,
              ),
          },
          {
            path: "companies/:id",
            loadComponent: () =>
              import("./features/admin/company-detail.component").then(
                (m) => m.CompanyDetailComponent,
              ),
          },
        ]
      : []),
    business("rfqs", rfqs),
    ...(buyer ? [business("rfqs/new", rfqEdit)] : []),
    ...(!supplier
      ? [
          business("rfqs/:id/edit", rfqEdit),
          business("rfqs/:id/quotations", quotations),
        ]
      : []),
    business("rfqs/:id", rfq),
    business("quotations", quotations),
    ...(supplier
      ? [
          business("quotations/new", quoteEdit),
          business("quotations/:id/edit", quoteEdit),
          business("quotations/:id/auction", () =>
            import("./features/auctions/auction-preview.component").then(
              (m) => m.AuctionPreviewComponent,
            ),
          ),
          business("quotations/:id/details", quote),
        ]
      : []),
    business("quotations/:id", quote),
    business("auctions", auctions),
    ...(buyer ? [business("auctions/new", auctionEdit)] : []),
    ...(!supplier ? [business("auctions/:id/edit", auctionEdit)] : []),
    business("auctions/:id/live", auction),
    business("auctions/:id/result", auction),
    business("auctions/:id", auction),
    business("orders", orders),
    ...(buyer
      ? [
          business("orders/:id/feedback", () =>
            import("./features/orders/feedback.component").then(
              (m) => m.FeedbackComponent,
            ),
          ),
        ]
      : []),
    business("orders/:id", order),
  ];
  return {
    path: role.toLowerCase(),
    data: { role },
    canActivate: [signedInGuard, roleGuard],
    loadComponent: () =>
      import("./features/layout/shell.component").then((m) => m.ShellComponent),
    children,
  };
}
export const routes: Routes = [
  {
    path: "",
    pathMatch: "full",
    loadComponent: () => import("./features/layout/public-pages.component").then(m=>m.LandingComponent),
  },
  {
    path: "login",
    loadComponent: () =>
      import("./features/auth/login.component").then((m) => m.LoginComponent),
  },
  {
    path: "register",
    loadComponent: () =>
      import("./features/auth/register.component").then(
        (m) => m.RegisterComponent,
      ),
  },
  {path:"service-unavailable",loadComponent:()=>import("./features/layout/public-pages.component").then(m=>m.UnavailableComponent)},
  workspace("BUYER"),
  workspace("SUPPLIER"),
  workspace("ADMIN"),
  {
    path: "forbidden",
    loadComponent: error,
    data: {
      title: "Access denied",
      message: "Your company role does not have access to this page.",
    },
  },
  { path: "**", loadComponent: error },
];
