export const MAX_TIMEOUT_SECONDS=28*24*60*60;
export function canBotModerateTarget(botHighestRolePosition:number,targetHighestRolePosition:number,targetIsGuildOwner:boolean,targetIsBot:boolean):boolean {
  return !targetIsGuildOwner&&!targetIsBot&&botHighestRolePosition>targetHighestRolePosition;
}
export function isValidTimeoutSeconds(seconds:number):boolean {
  return Number.isInteger(seconds)&&seconds>=60&&seconds<=MAX_TIMEOUT_SECONDS;
}
export function normalizeModerationReason(reason:string|undefined):string {
  return (reason?.trim()||"No reason provided.").slice(0,500);
}
