import {Events,PermissionFlagsBits,type GuildMember} from "discord.js";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
import {renderCommunityTemplate} from "../services/communityService.js";
const event={name:Events.GuildMemberAdd,async execute(member:GuildMember,context:BotContext){
 if(!config.ENABLE_GUILD_MEMBERS)return;
 const guild=await context.db.guild.upsert({where:{discordId:member.guild.id},create:{discordId:member.guild.id,name:member.guild.name},update:{name:member.guild.name}});
 const settings=await context.db.guildSettings.findUnique({where:{guildId:guild.id}});
 if(!settings)return;
 if(settings.autoRoleId){
  try{
   const [role,bot]=await Promise.all([member.guild.roles.fetch(settings.autoRoleId),member.guild.members.fetchMe()]);
   if(role&&!role.managed&&role.id!==member.guild.id&&bot.permissions.has(PermissionFlagsBits.ManageRoles)&&bot.roles.highest.position>role.position)await member.roles.add(role,"NEXORA configured auto-role");
   else context.logger.warn({guildId:member.guild.id,roleId:settings.autoRoleId},"Auto-role unavailable or above NEXORA");
  }catch(error){context.logger.warn({err:error,guildId:member.guild.id},"Auto-role assignment failed");}
 }
 if(settings.welcomeChannelId){
  try{
   const channel=await member.guild.channels.fetch(settings.welcomeChannelId);
   if(channel?.isTextBased()){
    const content=renderCommunityTemplate(settings.welcomeMessage??"Welcome {user} to {server}!",{id:member.id,username:member.user.username,guildName:member.guild.name,memberCount:member.guild.memberCount});
    await channel.send({content,allowedMentions:{parse:[],users:[member.id]}});
   }
  }catch(error){context.logger.warn({err:error,guildId:member.guild.id},"Welcome delivery failed");}
 }
}};
export default event;
