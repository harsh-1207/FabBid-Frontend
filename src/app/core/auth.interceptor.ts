import { inject } from "@angular/core";
import { HttpInterceptorFn, HttpErrorResponse } from "@angular/common/http";
import { Router } from "@angular/router";
import { catchError, throwError } from "rxjs";
import { SessionService } from "./session.service";
import { environment } from "../../environments/environment";
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService),
    router = inject(Router);
  const api = req.url.startsWith(environment.apiUrl + "/");
  const publicRequest =
    req.url.endsWith("/auth/login") || req.url.endsWith("/auth/register");
  const token = session.token();
  if (api && !publicRequest && token)
    req = req.clone({ setHeaders: { Authorization: "Bearer " + token } });
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      if (api && !publicRequest && error.status === 401) {
        session.clear();
        void router.navigate(["/login"], { queryParams: { expired: "1" } });
      }
      return throwError(() => error);
    }),
  );
};
