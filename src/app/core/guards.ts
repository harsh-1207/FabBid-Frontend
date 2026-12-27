import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { SessionService } from "./session.service";
import { AuthService } from "../services/auth.service";
export const signedInGuard: CanActivateFn = async () => {
  const session = inject(SessionService),
    router = inject(Router),
    auth = inject(AuthService);
  if (!session.token()) {
    session.clear();
    return router.createUrlTree(["/login"]);
  }
  try {
    await auth.refresh();
    return true;
  } catch {
    return router.createUrlTree(["/login"], { queryParams: { expired: "1" } });
  }
};
export const roleGuard: CanActivateFn = (route) => {
  const s = inject(SessionService),
    router = inject(Router);
  return (
    s.role() === route.data["role"] || router.createUrlTree(["/forbidden"])
  );
};
export const approvedGuard: CanActivateFn = () => {
  const s = inject(SessionService),
    router = inject(Router);
  return s.approved() || router.createUrlTree([s.prefix(), "profile"]);
};
export const homeGuard: CanActivateFn = () => {
  const s = inject(SessionService),
    router = inject(Router);
  return router.createUrlTree(
    s.token()
      ? [s.prefix(), s.approved() ? "dashboard" : "profile"]
      : ["/login"],
  );
};
