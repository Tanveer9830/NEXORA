import {randomUUID} from "node:crypto";
import {ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,PermissionFlagsBits,type Guild,type TextChannel,type ButtonInteraction,type GuildMember} from "discord.js";
import type {BotContext} from "../types/context.js";
import {canManageGuildPermission} from "./permissionService.js";

export async function getGuildScope(context:BotContext,guild:Guild) {
  const guildRecord=await context.db.guild.upsert({where:{discordId:guild.id},create:{discordId:guild.id,name:guild.name},update:{name:guild.name}});
  return {guildRecord,settings:await context.db.guildSettings.findUnique({where:{guildId:guildRecord.id}})};
}
export async function canManageTickets(context:BotContext,input:{userId:string;guildId:string;guildOwnerId:string;member:GuildMember}):Promise<boolean> {
  return (await canManageGuildPermission(context.db,{userId:input.userId,guildId:input.guildId,guildOwnerId:input.guildOwnerId,member:input.member,permission:"tickets.manage"})).allowed;
}
export function buildTicketControls(channelId:string) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("nexora:ticket:claim:"+channelId).setLabel("Claim").setEmoji("🙋").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("nexora:ticket:close:"+channelId).setLabel("Close").setEmoji("🔒").setStyle(ButtonStyle.Danger)
  );
}
export async function createTicketFromButton(interaction:ButtonInteraction,context:BotContext):Promise<void> {
  if(!interaction.inCachedGuild()){await interaction.reply({content:"Open a ticket from a server channel.",ephemeral:true});return;}
  const lockKey="nexora:ticket-lock:"+interaction.guildId+":"+interaction.user.id;
  const lockToken=randomUUID();
  const lockResult=await context.redis.set(lockKey,lockToken,"EX",25,"NX");
  if(lockResult!=="OK"){await interaction.reply({content:"Your ticket request is already being processed. Please try again.",ephemeral:true});return;}
  let createdChannel:TextChannel|null=null;
  try {
    const {guildRecord,settings}=await getGuildScope(context,interaction.guild);
    if(!settings?.ticketCategoryId){await interaction.reply({content:"Tickets are not configured in this server yet. A server manager must run /ticket setup.",ephemeral:true});return;}
    const existing=await context.db.ticket.findFirst({where:{guildId:guildRecord.id,ownerId:interaction.user.id,status:{in:["OPEN","CLAIMED"]}}});
    if(existing){await interaction.reply({content:"You already have an open ticket: <#"+existing.channelId+">.",ephemeral:true});return;}
    const botMember=await interaction.guild.members.fetchMe();
    if(!botMember.permissions.has(PermissionFlagsBits.ManageChannels)){await interaction.reply({content:"NEXORA needs the Discord Manage Channels permission to create private tickets.",ephemeral:true});return;}
    const category=await interaction.guild.channels.fetch(settings.ticketCategoryId).catch(()=>null);
    if(!category||category.type!==ChannelType.GuildCategory){await interaction.reply({content:"The configured ticket category no longer exists. A server manager must run /ticket setup again.",ephemeral:true});return;}
    const overwrites=[
      {id:interaction.guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},
      {id:interaction.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]},
      {id:botMember.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.ManageChannels]}
    ];
    if(settings.ticketStaffRoleId){
      const staffRole=await interaction.guild.roles.fetch(settings.ticketStaffRoleId).catch(()=>null);
      if(staffRole)overwrites.push({id:staffRole.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]});
    }
    const safeName=interaction.user.username.toLowerCase().replace(/[^a-z0-9-]/g,"-").replace(/-+/g,"-").slice(0,20)||"member";
    createdChannel=await interaction.guild.channels.create({name:"ticket-"+safeName,type:ChannelType.GuildText,parent:category.id,permissionOverwrites:overwrites,reason:"NEXORA ticket opened by "+interaction.user.id});
    let ticket;
    try {
      ticket=await context.db.ticket.create({data:{guildId:guildRecord.id,channelId:createdChannel.id,ownerId:interaction.user.id,category:"General",status:"OPEN"}});
    }catch(error){await createdChannel.delete("NEXORA ticket database record failed").catch(()=>null);createdChannel=null;throw error;}
    const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Support Ticket")
      .setDescription("Hello <@"+interaction.user.id+">. Please describe your request. A member of the support team will be with you.")
      .addFields({name:"Ticket",value:"#"+ticket.id.slice(-8),inline:true},{name:"Status",value:"Open",inline:true})
      .setFooter({text:"Please do not share passwords, tokens or sensitive account information."}).setTimestamp();
    await createdChannel.send({
      content:settings.ticketStaffRoleId?"<@&"+settings.ticketStaffRoleId+">":"<@"+interaction.user.id+">",
      embeds:[embed],components:[buildTicketControls(createdChannel.id)],
      allowedMentions:{parse:[],users:[interaction.user.id],roles:settings.ticketStaffRoleId?[settings.ticketStaffRoleId]:[]}
    });
    await interaction.reply({content:"Your private ticket has been created: <#"+createdChannel.id+">.",ephemeral:true});
  }catch(error){
    context.logger.error({err:error,guildId:interaction.guildId,userId:interaction.user.id},"Ticket creation failed");
    if(!interaction.replied)await interaction.reply({content:"NEXORA could not create your ticket. Please contact a server moderator.",ephemeral:true}).catch(()=>null);
  }finally{
    await context.redis.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",1,lockKey,lockToken)
      .catch(error=>context.logger.warn({err:error},"Could not release ticket creation lock"));
  }
}
export async function claimTicket(interaction:ButtonInteraction,context:BotContext,channelId:string):Promise<void>{
  if(!interaction.inCachedGuild()){await interaction.reply({content:"Tickets can only be managed inside their server.",ephemeral:true});return;}
  const {guildRecord}=await getGuildScope(context,interaction.guild);
  const ticket=await context.db.ticket.findFirst({where:{guildId:guildRecord.id,channelId}});
  if(!ticket){await interaction.reply({content:"This ticket no longer exists.",ephemeral:true});return;}
  if(!await canManageTickets(context,{userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member})){
    await interaction.reply({content:"You need the tickets.manage permission to claim support tickets.",ephemeral:true});return;
  }
  if(ticket.status==="CLOSED"){await interaction.reply({content:"This ticket is closed. Reopen it before claiming.",ephemeral:true});return;}
  if(ticket.claimedBy){await interaction.reply({content:ticket.claimedBy===interaction.user.id?"You already claimed this ticket.":"This ticket is already claimed by <@"+ticket.claimedBy+">.",ephemeral:true});return;}
  const result=await context.db.ticket.updateMany({where:{id:ticket.id,status:{in:["OPEN","CLAIMED"]},claimedBy:null},data:{status:"CLAIMED",claimedBy:interaction.user.id}});
  if(result.count!==1){await interaction.reply({content:"Another staff member claimed this ticket at the same time. Refresh the channel.",ephemeral:true});return;}
  await interaction.reply({content:"<@"+interaction.user.id+"> claimed this ticket.",ephemeral:false});
}
export async function closeTicket(interaction:ButtonInteraction,context:BotContext,channelId:string,reason="Closed by ticket owner or staff"):Promise<void>{
  if(!interaction.inCachedGuild()){await interaction.reply({content:"Tickets can only be managed inside their server.",ephemeral:true});return;}
  const {guildRecord}=await getGuildScope(context,interaction.guild);
  const ticket=await context.db.ticket.findFirst({where:{guildId:guildRecord.id,channelId}});
  if(!ticket){await interaction.reply({content:"This ticket no longer exists.",ephemeral:true});return;}
  const manager=await canManageTickets(context,{userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member});
  if(ticket.ownerId!==interaction.user.id&&!manager){await interaction.reply({content:"Only the ticket owner or a staff member with tickets.manage can close this ticket.",ephemeral:true});return;}
  if(ticket.status==="CLOSED"){await interaction.reply({content:"This ticket is already closed.",ephemeral:true});return;}
  await context.db.ticket.update({where:{id:ticket.id},data:{status:"CLOSED",closedBy:interaction.user.id,closeReason:reason,closedAt:new Date()}});
  const channel=await interaction.guild.channels.fetch(channelId).catch(()=>null);
  if(channel?.type===ChannelType.GuildText){
    await channel.permissionOverwrites.edit(ticket.ownerId,{SendMessages:false}).catch(error=>context.logger.warn({err:error,channelId},"Could not freeze ticket owner send permission"));
    await channel.setName(("closed-"+channel.name).slice(0,100)).catch(error=>context.logger.warn({err:error,channelId},"Could not rename closed ticket"));
    await channel.send({content:"This ticket was closed by <@"+interaction.user.id+">. A staff member can reopen it with /ticket reopen.",allowedMentions:{parse:[]}}).catch(()=>null);
  }
  await interaction.reply({content:"Ticket closed successfully.",ephemeral:true});
  const settings=await context.db.guildSettings.findUnique({where:{guildId:guildRecord.id}});
  if(settings?.ticketLogChannelId){
    const logChannel=await interaction.guild.channels.fetch(settings.ticketLogChannelId).catch(()=>null);
    if(logChannel?.isTextBased())await logChannel.send({
      embeds:[new EmbedBuilder().setColor(0x6b7280).setTitle("NEXORA • Ticket Closed")
        .addFields({name:"Channel",value:"<#"+channelId+">",inline:true},{name:"Owner",value:"<@"+ticket.ownerId+">",inline:true},{name:"Closed by",value:"<@"+interaction.user.id+">",inline:true},{name:"Reason",value:reason.slice(0,1000)}).setTimestamp()],
      allowedMentions:{parse:[]}
    }).catch(error=>context.logger.warn({err:error},"Could not post ticket close log"));
  }
}
