export type AccessLevel="public"|"guildAdmin"|"owner";
export interface AuthorizationContext {
  userId:string;
  guildId?:string|null;
  guildOwnerId?:string|null;
  memberRoleIds?:readonly string[];
  ownerIds:ReadonlySet<string>;
  adminUserIds?:ReadonlySet<string>;
  adminRoleIds?:ReadonlySet<string>;
  permissionGrants?:ReadonlySet<string>;
  access:AccessLevel;
  permission?:string;
}
export interface AuthorizationResult {allowed:boolean;reason:"bot_owner"|"public"|"guild_owner"|"guild_permission"|"guild_admin"|"owner_only"|"guild_required"|"forbidden";}
export function isBotOwner(userId:string,ownerIds:ReadonlySet<string>):boolean{return ownerIds.has(userId);}
export function isGuildOwner(userId:string,guildOwnerId?:string|null):boolean{return Boolean(guildOwnerId&&userId===guildOwnerId);}
export function isGuildAdmin(userId:string,roleIds:readonly string[],adminUserIds:ReadonlySet<string>,adminRoleIds:ReadonlySet<string>):boolean {
  return adminUserIds.has(userId)||roleIds.some(roleId=>adminRoleIds.has(roleId));
}
/** Global owner is deliberately checked before every application-level rule. */
export function authorizeCommand(context:AuthorizationContext):AuthorizationResult {
  if(isBotOwner(context.userId,context.ownerIds)) return {allowed:true,reason:"bot_owner"};
  if(context.access==="public") return {allowed:true,reason:"public"};
  if(context.access==="owner") return {allowed:false,reason:"owner_only"};
  if(!context.guildId) return {allowed:false,reason:"guild_required"};
  if(isGuildOwner(context.userId,context.guildOwnerId)) return {allowed:true,reason:"guild_owner"};
  const admin=isGuildAdmin(context.userId,context.memberRoleIds??[],context.adminUserIds??new Set(),context.adminRoleIds??new Set());
  if(!admin) return {allowed:false,reason:"forbidden"};
  if(context.permission&&!((context.permissionGrants??new Set()).has(context.permission)||(context.permissionGrants??new Set()).has("*"))) return {allowed:false,reason:"forbidden"};
  return {allowed:true,reason:context.permission?"guild_permission":"guild_admin"};
}
export function canUsePrivateComponent(actorId:string,sessionOwnerId:string,ownerIds:ReadonlySet<string>):boolean {
  return isBotOwner(actorId,ownerIds)||actorId===sessionOwnerId;
}
