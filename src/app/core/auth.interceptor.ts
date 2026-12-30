import { inject } from "@angular/core";
import { HttpInterceptorFn, HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import { catchError, throwError,from,switchMap } from "rxjs";
import { SessionService } from "./session.service";
import { environment } from "../../environments/environment";
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService),
    router = inject(Router);
  const api = req.url.startsWith(environment.apiUrl + "/");
  const publicRequest =
    req.url.endsWith("/auth/login") || req.url.endsWith("/auth/register") || req.url.endsWith("/auth/refresh") || req.url.endsWith("/auth/revoke");
  const send=()=>{const token=session.token();return next(api&&!publicRequest&&token?req.clone({setHeaders:{Authorization:"Bearer "+token}}):req);};
  return (api&&!publicRequest?from(session.ensureAccess()).pipe(switchMap(send)):send()).pipe(
    catchError((error: HttpErrorResponse) => {
      if (api && [0,502,503,504].includes(error.status)) {
        if (!router.url.startsWith('/service-unavailable')) void router.navigate(['/service-unavailable'],{queryParams:{returnTo:router.url,service:((req.url.split("/")[3]||"")==="auth"?"identity":(req.url.split("/")[3]||"backend"))}});
      } else if (api && !publicRequest && (error.status === 401 || error.message === "Session expired")) {
        session.clear();
        void router.navigate(["/login"], { queryParams: { expired: "1" } });
      }
      return throwError(() => error);
    }),
  );
};
