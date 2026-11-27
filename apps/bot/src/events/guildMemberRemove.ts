import {Events,type GuildMember} from "discord.js";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
import {renderCommunityTemplate} from "../services/communityService.js";
const event={name:Events.GuildMemberRemove,async execute(member:GuildMember,context:BotContext){
 if(!config.ENABLE_GUILD_MEMBERS)return;
 const guild=await context.db.guild.findUnique({where:{discordId:member.guild.id}});
 if(!guild)return;
 const settings=await context.db.guildSettings.findUnique({where:{guildId:guild.id}});
 if(!settings?.goodbyeChannelId)return;
 try{
  const channel=await member.guild.channels.fetch(settings.goodbyeChannelId);
  if(channel?.isTextBased()){
   const content=renderCommunityTemplate(settings.goodbyeMessage??"{username} has left {server}.",{id:member.id,username:member.user.username,guildName:member.guild.name,memberCount:member.guild.memberCount});
   await channel.send({content,allowedMentions:{parse:[]}});
  }
 }catch(error){context.logger.warn({err:error,guildId:member.guild.id},"Goodbye delivery failed");}
}};
export default event;
