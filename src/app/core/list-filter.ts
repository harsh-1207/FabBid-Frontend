import {Page} from "../models/common";
/** Load every authorised server page so searches are not limited to the visible page. */
export async function allPages<T>(load:(page:number,size:number)=>Promise<Page<T>>):Promise<T[]>{
 const first=await load(0,100);const rows=[...first.content];
 for(let page=1;page<first.totalPages;page++){const next=await load(page,100);rows.push(...next.content);}
 return rows;
}
export function matches(query:string,...values:(string|null|undefined)[]):boolean{const q=query.trim().toLowerCase();return !q||values.some(v=>v?.toLowerCase().includes(q));}
export function localPage<T>(rows:T[],page=0,size=20):Page<T>{const totalPages=Math.ceil(rows.length/size);const current=Math.max(0,Math.min(page,totalPages-1));return {content:rows.slice(current*size,(current+1)*size),page:current,size,totalElements:rows.length,totalPages};}
