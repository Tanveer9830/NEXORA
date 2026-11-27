import {PermissionFlagsBits} from "discord.js";

const dangerousPermissions=[
  PermissionFlagsBits.Administrator,PermissionFlagsBits.ManageGuild,PermissionFlagsBits.ManageRoles,
  PermissionFlagsBits.ManageChannels,PermissionFlagsBits.ManageWebhooks,PermissionFlagsBits.BanMembers,
  PermissionFlagsBits.KickMembers,PermissionFlagsBits.ModerateMembers
];
const dangerousMask=dangerousPermissions.reduce((mask,value)=>mask|value,0n);

export function hasDangerousPermissionIncrease(before:bigint,after:bigint):boolean {
  return ((after & ~before) & dangerousMask)!==0n;
}
export function thresholdExceeded(count:number,threshold:number,trusted:boolean):boolean {
  return !trusted&&count>=threshold;
}
export function calculateRiskScore(baseRisk:number,count:number):number {
  return Math.max(0,Math.min(100,baseRisk+Math.max(0,count-1)*10));
}
