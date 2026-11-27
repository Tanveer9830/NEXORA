import { PermissionSubjectType, type PrismaClient } from "@prisma/client";
import type { GuildMember } from "discord.js";
import { config } from "@nexora/config";
import { authorizeCommand, type AccessLevel } from "./authorization.js";
export interface CommandAuthorization {
  userId:string; guildId:string|null; guildOwnerId:string|null; member:GuildMember|null;
  access:AccessLevel; permission?:string;
}
export async function checkCommandPermission(db:PrismaClient,input:CommandAuthorization) {
  if(config.ownerIds.has(input.userId)) return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});
  if(input.access==="public"||input.access==="owner") return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});
  if(!input.guildId) return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});

  // Store internal relational IDs, while Discord snowflakes remain unique external identifiers.
  const guild=await db.guild.upsert({
    where:{discordId:input.guildId},
    create:{discordId:input.guildId},
    update:{}
  });
  const roleIds=input.member?.roles.cache.map(role=>role.id)??[];
  const [adminUser,adminRoles,permissionRows]=await Promise.all([
    db.guildAdminUser.findUnique({where:{guildId_userId:{guildId:guild.id,userId:input.userId}}}),
    roleIds.length?db.guildAdminRole.findMany({where:{guildId:guild.id,roleId:{in:roleIds}}}):Promise.resolve([]),
    input.permission?db.guildAdminPermission.findMany({
      where:{guildId:guild.id,OR:[
        {subjectType:PermissionSubjectType.USER,subjectId:input.userId},
        ...(roleIds.length?[{subjectType:PermissionSubjectType.ROLE,subjectId:{in:roleIds}}]:[])
      ]}
    }):Promise.resolve([])
  ]);
  return authorizeCommand({
    userId:input.userId,guildId:input.guildId,guildOwnerId:input.guildOwnerId,
    memberRoleIds:roleIds,ownerIds:config.ownerIds,
    adminUserIds:new Set(adminUser?[input.userId]:[]),
    adminRoleIds:new Set(adminRoles.map(row=>row.roleId)),
    permissionGrants:new Set(permissionRows.map(row=>row.permission)),
    access:input.access,permission:input.permission
  });
}
