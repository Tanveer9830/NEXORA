import {PermissionSubjectType,type PrismaClient} from "@prisma/client";
import {PermissionFlagsBits,type GuildMember} from "discord.js";
import {config} from "@nexora/config";
import {authorizeCommand,type AccessLevel} from "./authorization.js";

export interface CommandAuthorization {
  userId:string;guildId:string|null;guildOwnerId:string|null;member:GuildMember|null;
  access:AccessLevel;permission?:string;
}
export async function checkCommandPermission(db:PrismaClient,input:CommandAuthorization) {
  if(config.ownerIds.has(input.userId)) return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});
  if(input.access==="public"||input.access==="owner") return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});
  if(!input.guildId) return authorizeCommand({userId:input.userId,ownerIds:config.ownerIds,access:input.access});
  const guild=await db.guild.upsert({where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}});
  const roleIds=input.member?.roles.cache.map(role=>role.id)??[];
  const [adminUser,adminRoles,permissionRows]=await Promise.all([
    db.guildAdminUser.findUnique({where:{guildId_userId:{guildId:guild.id,userId:input.userId}}}),
    roleIds.length?db.guildAdminRole.findMany({where:{guildId:guild.id,roleId:{in:roleIds}}}):Promise.resolve([]),
    input.permission?db.guildAdminPermission.findMany({where:{guildId:guild.id,OR:[
      {subjectType:PermissionSubjectType.USER,subjectId:input.userId},
      ...(roleIds.length?[{subjectType:PermissionSubjectType.ROLE,subjectId:{in:roleIds}}]:[])
    ]}}):Promise.resolve([])
  ]);
  return authorizeCommand({
    userId:input.userId,guildId:input.guildId,guildOwnerId:input.guildOwnerId,memberRoleIds:roleIds,
    ownerIds:config.ownerIds,adminUserIds:new Set(adminUser?[input.userId]:[]),
    adminRoleIds:new Set(adminRoles.map(row=>row.roleId)),
    permissionGrants:new Set(permissionRows.map(row=>row.permission)),
    access:input.access,permission:input.permission
  });
}

export type AdminManagementAuthority="botOwner"|"guildOwner"|"discordManageGuild"|"delegated"|"denied";
export interface AdminManagementResult {allowed:boolean;authority:AdminManagementAuthority;guildDbId?:string;}
export async function canManageGuildAdmins(
  db:PrismaClient,input:{userId:string;guildId:string|null;guildOwnerId:string|null;member:GuildMember|null}
):Promise<AdminManagementResult> {
  if(config.ownerIds.has(input.userId)) {
    if(!input.guildId)return {allowed:false,authority:"denied"};
    const guild=await db.guild.upsert({where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}});
    return {allowed:true,authority:"botOwner",guildDbId:guild.id};
  }
  if(!input.guildId||!input.member)return {allowed:false,authority:"denied"};
  const guild=await db.guild.upsert({where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}});
  if(input.userId===input.guildOwnerId)return {allowed:true,authority:"guildOwner",guildDbId:guild.id};
  if(input.member.permissions.has(PermissionFlagsBits.ManageGuild))return {allowed:true,authority:"discordManageGuild",guildDbId:guild.id};
  const roleIds=input.member.roles.cache.map(role=>role.id);
  const [adminUser,adminRoles,grants]=await Promise.all([
    db.guildAdminUser.findUnique({where:{guildId_userId:{guildId:guild.id,userId:input.userId}}}),
    roleIds.length?db.guildAdminRole.findMany({where:{guildId:guild.id,roleId:{in:roleIds}}}):Promise.resolve([]),
    db.guildAdminPermission.findMany({where:{guildId:guild.id,OR:[
      {subjectType:PermissionSubjectType.USER,subjectId:input.userId},
      ...(roleIds.length?[{subjectType:PermissionSubjectType.ROLE,subjectId:{in:roleIds}}]:[])
    ]}})
  ]);
  const admin=Boolean(adminUser)||adminRoles.length>0;
  const canDelegate=grants.some(grant=>grant.permission==="admin.manage");
  return admin&&canDelegate?{allowed:true,authority:"delegated",guildDbId:guild.id}:{allowed:false,authority:"denied",guildDbId:guild.id};
}

export async function canManageGuildPermission(
  db:PrismaClient,input:{userId:string;guildId:string|null;guildOwnerId:string|null;member:GuildMember|null;permission:string}
):Promise<{allowed:boolean;guildDbId?:string}> {
  if(!input.guildId)return {allowed:false};
  if(config.ownerIds.has(input.userId)) {
    const guild=await db.guild.upsert({where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}});
    return {allowed:true,guildDbId:guild.id};
  }
  if(!input.member)return {allowed:false};
  const guild=await db.guild.upsert({where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}});
  if(input.userId===input.guildOwnerId||input.member.permissions.has(PermissionFlagsBits.ManageGuild)) {
    return {allowed:true,guildDbId:guild.id};
  }
  const roleIds=input.member.roles.cache.map(role=>role.id);
  const [adminUser,adminRoles,grants]=await Promise.all([
    db.guildAdminUser.findUnique({where:{guildId_userId:{guildId:guild.id,userId:input.userId}}}),
    roleIds.length?db.guildAdminRole.findMany({where:{guildId:guild.id,roleId:{in:roleIds}}}):Promise.resolve([]),
    db.guildAdminPermission.findMany({where:{guildId:guild.id,OR:[
      {subjectType:PermissionSubjectType.USER,subjectId:input.userId},
      ...(roleIds.length?[{subjectType:PermissionSubjectType.ROLE,subjectId:{in:roleIds}}]:[])
    ]}})
  ]);
  const isAdmin=Boolean(adminUser)||adminRoles.length>0;
  return {allowed:isAdmin&&grants.some(grant=>grant.permission===input.permission),guildDbId:guild.id};
}
