import { Component,inject,OnDestroy } from "@angular/core";
import { RouterOutlet,Router } from "@angular/router";
import {SessionService} from "./core/session.service";
@Component({
  selector: "app-root",
  standalone: true,
  imports: [RouterOutlet],
  template: "<router-outlet></router-outlet>",
})
export class AppComponent implements OnDestroy {
 private session=inject(SessionService);private router=inject(Router);
 private timer=setInterval(()=>{if(!this.session.hasSession())return;if(this.session.idle()){void this.session.revoke();void this.router.navigate(['/login'],{queryParams:{expired:1}});}else void this.session.ensureAccess().catch(e=>{if(e?.status===401){this.session.clear();void this.router.navigate(['/login'],{queryParams:{expired:1}});}});},30000);
 ngOnDestroy(){clearInterval(this.timer);}
}
