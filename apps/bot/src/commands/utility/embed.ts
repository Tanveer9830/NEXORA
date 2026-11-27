import {ChannelType,EmbedBuilder,PermissionFlagsBits,SlashCommandBuilder,type GuildMember,type TextChannel} from "discord.js";
import type {Command} from "../../types/command.js";
import {canManageGuildPermission} from "../../services/permissionService.js";
const data=new SlashCommandBuilder().setName("embed").setDescription("Send a simple formatted embed to a server channel.")
 .addChannelOption(o=>o.setName("channel").setDescription("Text channel.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(true))
 .addStringOption(o=>o.setName("title").setDescription("Embed title.").setMaxLength(200).setRequired(true))
 .addStringOption(o=>o.setName("description").setDescription("Embed text.").setMaxLength(3500).setRequired(true))
 .addStringOption(o=>o.setName("color").setDescription("Hex color, such as #7B2FBE.").setMaxLength(7).setRequired(false));
const command:Command={data,description:"Send a configurable embed in a server channel.",access:"public",async execute(interaction,context){
 if(!interaction.inCachedGuild()){await interaction.reply({content:"Run this command inside a server.",ephemeral:true});return;}
 const allowed=(await canManageGuildPermission(context.db,{userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member as GuildMember,permission:"community.manage"})).allowed;
 if(!allowed){await interaction.reply({content:"You need community.manage to send embeds.",ephemeral:true});return;}
 const channel=interaction.options.getChannel("channel",true);
 if(channel.type!==ChannelType.GuildText&&channel.type!==ChannelType.GuildAnnouncement){await interaction.reply({content:"Choose a text or announcement channel.",ephemeral:true});return;}
 const me=await interaction.guild.members.fetchMe();
 if(!me.permissionsIn(channel).has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks])){
  await interaction.reply({content:"NEXORA needs View Channel, Send Messages and Embed Links in the destination channel.",ephemeral:true});return;
 }
 const raw=interaction.options.getString("color")??"#7B2FBE";
 if(!/^#[0-9a-fA-F]{6}$/.test(raw)){await interaction.reply({content:"Color must be a six-digit hexadecimal value such as #7B2FBE.",ephemeral:true});return;}
 const embed=new EmbedBuilder().setColor(Number.parseInt(raw.slice(1),16))
  .setTitle(interaction.options.getString("title",true))
  .setDescription(interaction.options.getString("description",true))
  .setFooter({text:"NEXORA • "+interaction.guild.name}).setTimestamp();
 await (channel as TextChannel).send({embeds:[embed],allowedMentions:{parse:[]}});
 await interaction.reply({content:"Embed sent to <#"+channel.id+">.",ephemeral:true});
}};
export default command;
