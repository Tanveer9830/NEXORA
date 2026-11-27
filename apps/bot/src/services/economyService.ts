import {randomInt} from "node:crypto";
import type {BotContext} from "../types/context.js";
export const DAILY_REWARD=100;
export const WORK_COOLDOWN_MS=4*60*60*1000;
export const SHOP_ITEMS=[
 {key:"nexora-frame",name:"NEXORA Profile Frame",description:"A virtual collectible profile frame.",price:500},
 {key:"cyan-tag",name:"Cyan Collector Tag",description:"A virtual collectible tag.",price:300},
 {key:"purple-title",name:"Purple Title Token",description:"A virtual collectible title token.",price:750}
] as const;
export async function ensureEconomyAccount(context:BotContext,guildId:string,guildName:string,userId:string) {
 const guild=await context.db.guild.upsert({where:{discordId:guildId},create:{discordId:guildId,name:guildName},update:{name:guildName}});
 const account=await context.db.economyAccount.upsert({
  where:{guildId_userId:{guildId:guild.id,userId}},
  create:{guildId:guild.id,userId,balance:0},update:{}
 });
 return {guild,account};
}
export function getRemainingCooldown(last:Date|null,period:number,now=Date.now()):number {
 return last?Math.max(0,last.getTime()+period-now):0;
}
export function makeWorkReward():number{return randomInt(20,51);}
