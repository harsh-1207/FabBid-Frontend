import { HttpClient } from "@angular/common/http";
import {firstValueFrom,timeout} from "rxjs";
import { inject } from "@angular/core";
import { CanActivateFn, Router } from "@angular/router";
import { SessionService } from "./session.service";
import { AuthService } from "../services/auth.service";
export const signedInGuard: CanActivateFn = async (_route,state) => {
  const session = inject(SessionService),
    router = inject(Router),
    auth = inject(AuthService);
  if (!session.hasSession() || session.idle()) {
    session.clear();
    return router.createUrlTree(["/login"]);
  }
  try {
    await session.ensureAccess();
    await auth.refresh();
    return true;
  } catch (e) {
    if ([0,502,503,504].includes((e as {status:number}).status)) return router.createUrlTree(["/service-unavailable"],{queryParams:{returnTo:state.url,service:"identity"}});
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
  return s.approved() || router.createUrlTree([s.prefix(), "welcome"]);
};
export const availableGuard:CanActivateFn=async(route,state)=>{
 const http=inject(HttpClient),router=inject(Router),session=inject(SessionService);
 const path=route.routeConfig?.path||'';const segment=path.split('/')[0];
 const service=({rfqs:'procurement',quotations:'procurement',auctions:'auction',orders:'order',companies:'admin',profile:'identity',notifications:'identity'} as Record<string,string>)[segment];
 const required=new Set<string>(session.role()==='ADMIN'?['admin']:[]);if(service)required.add(service);
 for(const name of required)try{const health=await firstValueFrom(http.get<{status:string}>(`/docs/${name}/actuator/health`).pipe(timeout(6000)));if(health.status!=='UP')throw Error('Unavailable');}catch{return router.createUrlTree(['/service-unavailable'],{queryParams:{returnTo:state.url,service:name}});}
 return true;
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
