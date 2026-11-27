export function canAccessTicket(ownerId:string,userId:string,isTicketManager:boolean):boolean {
  return ownerId===userId||isTicketManager;
}
export function canClaimTicket(status:string,claimedBy:string|null):boolean {
  return status!=="CLOSED"&&claimedBy===null;
}
export function canReopenTicket(status:string):boolean {
  return status==="CLOSED";
}
