export interface PaymentStage {amount:number;status:'PENDING'|'SUBMITTED'|'VERIFIED'|'REJECTED';invoiceNumber:string;invoiceGeneratedAt?:string;reference?:string;filename?:string;rejectionReason?:string;submittedAt?:string;verifiedAt?:string;}
export interface Payments {advance:PaymentStage;balance:PaymentStage;cancellationLocked:boolean;buyerName:string;supplierName:string;}
