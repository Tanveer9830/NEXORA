import {Events,type Message} from "discord.js";
import {randomInt} from "node:crypto";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
const event={name:Events.MessageCreate,async execute(message:Message,context:BotContext){
 if(!config.ENABLE_MESSAGE_XP||!message.guild||message.author.bot||message.webhookId)return;
 const guild=await context.db.guild.findUnique({where:{discordId:message.guild.id},select:{id:true}});
 if(!guild)return;
 const settings=await context.db.guildSettings.findUnique({where:{guildId:guild.id},select:{modules:true}});
 const modules=settings?.modules;
 if(!modules||typeof modules!=="object"||Array.isArray(modules)||!("leveling" in modules)||(modules as Record<string,unknown>).leveling!==true)return;
 const key="nexora:xp:"+guild.id+":"+message.author.id;
 if(await context.redis.set(key,"1","EX",60,"NX")!=="OK")return;
 try{
  const profile=await context.db.xpProfile.upsert({where:{guildId_userId:{guildId:guild.id,userId:message.author.id}},create:{guildId:guild.id,userId:message.author.id,xp:0,level:0,messages:0},update:{}});
  const updated=await context.db.xpProfile.update({where:{id:profile.id},data:{xp:{increment:randomInt(15,26)},messages:{increment:1}}});
  const level=Math.floor(Math.sqrt(updated.xp/100));
  if(level>updated.level)await context.db.xpProfile.update({where:{id:updated.id},data:{level}});
 }catch(error){await context.redis.del(key).catch(()=>null);context.logger.warn({err:error,guildId:message.guild.id,userId:message.author.id},"XP update failed");}
}};
export default event;
