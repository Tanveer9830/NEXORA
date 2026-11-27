import {
  ActionRowBuilder,AttachmentBuilder,ButtonBuilder,ButtonStyle,ChannelType,EmbedBuilder,
  PermissionFlagsBits,SlashCommandBuilder,type GuildMember,type TextChannel
} from "discord.js";
import type {Command} from "../../types/command.js";
import {config} from "@nexora/config";
import {canManageGuildPermission} from "../../services/permissionService.js";
import {getGuildScope} from "../../services/ticketService.js";
import {canAccessTicket,canClaimTicket,canReopenTicket} from "../../security/ticketRules.js";

const data=new SlashCommandBuilder().setName("ticket").setDescription("Configure and manage private support tickets.")
  .addSubcommand(s=>s.setName("setup").setDescription("Configure the ticket category, support role and logs.")
    .addChannelOption(o=>o.setName("category").setDescription("Category for private ticket channels.").addChannelTypes(ChannelType.GuildCategory).setRequired(true))
    .addRoleOption(o=>o.setName("staff-role").setDescription("Role allowed to view and claim tickets.").setRequired(false))
    .addChannelOption(o=>o.setName("log-channel").setDescription("Channel for ticket close logs.").addChannelTypes(ChannelType.GuildText).setRequired(false)))
  .addSubcommand(s=>s.setName("panel").setDescription("Post a public button panel for opening private tickets."))
  .addSubcommand(s=>s.setName("add").setDescription("Give a user access to the current ticket.")
    .addUserOption(o=>o.setName("user").setDescription("User to add.").setRequired(true)))
  .addSubcommand(s=>s.setName("remove").setDescription("Remove a user's access to the current ticket.")
    .addUserOption(o=>o.setName("user").setDescription("User to remove.").setRequired(true)))
  .addSubcommand(s=>s.setName("claim").setDescription("Claim the current ticket."))
  .addSubcommand(s=>s.setName("close").setDescription("Close the current ticket.")
    .addStringOption(o=>o.setName("reason").setDescription("Reason for closing.").setMaxLength(300).setRequired(false)))
  .addSubcommand(s=>s.setName("reopen").setDescription("Reopen the current closed ticket."))
  .addSubcommand(s=>s.setName("transcript").setDescription("Export the latest messages in the current ticket as a text file."));

const command:Command={
  data,description:"Configure private ticket panels and manage open support tickets.",access:"public",
  async execute(interaction,context) {
    if(!interaction.inCachedGuild()) {
      await interaction.reply({content:"Run ticket commands inside a server where NEXORA is present.",ephemeral:true});return;
    }
    const sub=interaction.options.getSubcommand();
    const scope=await getGuildScope(context,interaction.guild);
    const canManage=async(permission="tickets.manage")=>{
      const result=await canManageGuildPermission(context.db,{
        userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,
        member:interaction.member as GuildMember,permission
      });
      return result.allowed;
    };

    if(sub==="setup") {
      if(!await canManage()) {
        await interaction.reply({content:"Only the server owner, a Discord Manage Server member, or a NEXORA admin with tickets.manage can configure tickets.",ephemeral:true});return;
      }
      const category=interaction.options.getChannel("category",true);
      const staffRole=interaction.options.getRole("staff-role");
      const logChannel=interaction.options.getChannel("log-channel");
      await context.db.guildSettings.upsert({
        where:{guildId:scope.guildRecord.id},
        create:{
          guildId:scope.guildRecord.id,ticketCategoryId:category.id,
          ticketStaffRoleId:staffRole?.id??null,ticketLogChannelId:logChannel?.id??null
        },
        update:{
          ticketCategoryId:category.id,ticketStaffRoleId:staffRole?.id??null,ticketLogChannelId:logChannel?.id??null
        }
      });
      await context.db.ownerAuditLog.create({data:{
        guildId:scope.guildRecord.id,actorId:interaction.user.id,action:"TICKET_SETUP",
        metadata:{categoryId:category.id,staffRoleId:staffRole?.id??null,logChannelId:logChannel?.id??null}
      }});
      await interaction.reply({
        content:"Ticket settings saved. Category: <#"+category.id+">. Staff role: "+(staffRole?staffRole.toString():"not set")+". Log channel: "+(logChannel?"<#"+logChannel.id+">":"not set")+".",
        ephemeral:true
      });return;
    }

    if(sub==="panel") {
      if(!await canManage()) {
        await interaction.reply({content:"You need tickets.manage to post the ticket panel.",ephemeral:true});return;
      }
      if(!scope.settings?.ticketCategoryId) {
        await interaction.reply({content:"Configure tickets first with /ticket setup.",ephemeral:true});return;
      }
      const channel=interaction.channel;
      if(!channel||channel.type!==ChannelType.GuildText) {
        await interaction.reply({content:"Run /ticket panel in a regular text channel.",ephemeral:true});return;
      }
      const me=await interaction.guild.members.fetchMe();
      if(!me.permissionsIn(channel).has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks])) {
        await interaction.reply({content:"NEXORA needs View Channel, Send Messages and Embed Links in this channel.",ephemeral:true});return;
      }
      const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Support Center")
        .setDescription("Need help? Press the button below to create a private support ticket. Only you and the configured support team will be able to view it.")
        .setFooter({text:"Please do not send passwords, tokens or other secret credentials."});
      const row=new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId("nexora:ticket:open").setLabel("Open a Ticket").setEmoji("🎫").setStyle(ButtonStyle.Primary)
      );
      await channel.send({embeds:[embed],components:[row]});
      await interaction.reply({content:"Ticket panel posted in <#"+channel.id+">.",ephemeral:true});return;
    }

    const channel=interaction.channel;
    if(!channel||channel.type!==ChannelType.GuildText) {
      await interaction.reply({content:"Run this ticket command inside the ticket's text channel.",ephemeral:true});return;
    }
    const ticket=await context.db.ticket.findFirst({
      where:{guildId:scope.guildRecord.id,channelId:channel.id}
    });
    if(!ticket) {
      await interaction.reply({content:"This channel is not a NEXORA ticket.",ephemeral:true});return;
    }

    if(sub==="add"||sub==="remove") {
      if(!await canManage()) {
        await interaction.reply({content:"You need tickets.manage to change ticket participants.",ephemeral:true});return;
      }
      const user=interaction.options.getUser("user",true);
      if(user.bot) {await interaction.reply({content:"Bot accounts cannot be added as ticket participants.",ephemeral:true});return;}
      if(user.id===ticket.ownerId&&sub==="remove") {
        await interaction.reply({content:"The ticket owner cannot be removed from their own ticket.",ephemeral:true});return;
      }
      if(sub==="add") {
        await channel.permissionOverwrites.edit(user.id,{
          ViewChannel:true,SendMessages:true,ReadMessageHistory:true,AttachFiles:true
        });
      } else {
        await channel.permissionOverwrites.delete(user.id);
      }
      await interaction.reply({content:sub==="add"?"Added <@"+user.id+"> to this ticket.":"Removed the explicit channel access for <@"+user.id+">.",ephemeral:true});return;
    }

    if(sub==="claim") {
      if(!await canManage()) {
        await interaction.reply({content:"You need tickets.manage to claim tickets.",ephemeral:true});return;
      }
      if(!canClaimTicket(ticket.status,ticket.claimedBy)) {
        await interaction.reply({content:ticket.claimedBy?"This ticket is already claimed by <@"+ticket.claimedBy+">.":"Closed tickets must be reopened before claiming.",ephemeral:true});return;
      }
      const result=await context.db.ticket.updateMany({
        where:{id:ticket.id,status:{in:["OPEN","CLAIMED"]},claimedBy:null},
        data:{status:"CLAIMED",claimedBy:interaction.user.id}
      });
      await interaction.reply({content:result.count===1?"Ticket claimed by <@"+interaction.user.id+">.":"Another staff member claimed this ticket first.",ephemeral:true});return;
    }

    if(sub==="close") {
      const manager=await canManage();
      if(!canAccessTicket(ticket.ownerId,interaction.user.id,manager)) {
        await interaction.reply({content:"Only the ticket owner or a staff member with tickets.manage can close this ticket.",ephemeral:true});return;
      }
      if(ticket.status==="CLOSED") {await interaction.reply({content:"This ticket is already closed.",ephemeral:true});return;}
      const reason=interaction.options.getString("reason")??"Closed by ticket owner or staff";
      await context.db.ticket.update({where:{id:ticket.id},data:{
        status:"CLOSED",closedBy:interaction.user.id,closeReason:reason,closedAt:new Date()
      }});
      await channel.permissionOverwrites.edit(ticket.ownerId,{SendMessages:false}).catch(error=>context.logger.warn({err:error},"Could not freeze ticket owner send permission"));
      await channel.setName(("closed-"+channel.name).slice(0,100)).catch(error=>context.logger.warn({err:error},"Could not rename closed ticket"));
      await interaction.reply({content:"Ticket closed. Reason: "+reason,ephemeral:true});
      if(scope.settings?.ticketLogChannelId) {
        const logChannel=await interaction.guild.channels.fetch(scope.settings.ticketLogChannelId).catch(()=>null);
        if(logChannel?.isTextBased()) await logChannel.send({
          embeds:[new EmbedBuilder().setColor(0x6b7280).setTitle("NEXORA • Ticket Closed")
            .addFields({name:"Channel",value:"<#"+channel.id+">",inline:true},{name:"Owner",value:"<@"+ticket.ownerId+">",inline:true},{name:"Closed by",value:"<@"+interaction.user.id+">",inline:true},{name:"Reason",value:reason.slice(0,1000)})
            .setTimestamp()],
          allowedMentions:{parse:[]}
        }).catch(error=>context.logger.warn({err:error},"Could not post ticket log"));
      }
      return;
    }

    if(sub==="reopen") {
      if(!await canManage()) {
        await interaction.reply({content:"You need tickets.manage to reopen tickets.",ephemeral:true});return;
      }
      if(!canReopenTicket(ticket.status)) {await interaction.reply({content:"This ticket is already open.",ephemeral:true});return;}
      await context.db.ticket.update({where:{id:ticket.id},data:{
        status:"OPEN",claimedBy:null,closedBy:null,closeReason:null,closedAt:null
      }});
      await channel.permissionOverwrites.edit(ticket.ownerId,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true});
      await channel.setName(channel.name.replace(/^closed-/,"").slice(0,100));
      await interaction.reply({content:"Ticket reopened. The ticket owner can send messages again.",ephemeral:true});return;
    }

    if(sub==="transcript") {
      const manager=await canManage();
      if(!canAccessTicket(ticket.ownerId,interaction.user.id,manager)) {
        await interaction.reply({content:"Only the ticket owner or support staff with tickets.manage can export this transcript.",ephemeral:true});return;
      }
      if(!config.ENABLE_MESSAGE_CONTENT) {
        await interaction.reply({content:"Transcript export is disabled. Set ENABLE_MESSAGE_CONTENT=true and enable the privileged Message Content intent in the Discord Developer Portal, then restart NEXORA.",ephemeral:true});return;
      }
      const me=await interaction.guild.members.fetchMe();
      if(!me.permissionsIn(channel).has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.ReadMessageHistory])) {
        await interaction.reply({content:"NEXORA needs View Channel and Read Message History in this ticket to export a transcript.",ephemeral:true});return;
      }
      await interaction.deferReply({ephemeral:true});
      const messages=await channel.messages.fetch({limit:100});
      const transcript=[...messages.values()].sort((a,b)=>a.createdTimestamp-b.createdTimestamp).map(message=>{
        const time=new Date(message.createdTimestamp).toISOString();
        const body=message.content||"[No text content]";
        const attachments=[...message.attachments.values()].map(file=>file.url).join(" ");
        return "["+time+"] "+message.author.tag+": "+body+(attachments?"\nAttachments: "+attachments:"");
      }).join("\n\n");
      const file=new AttachmentBuilder(Buffer.from("Ticket "+ticket.id+"\nServer: "+interaction.guild.name+"\nOwner: "+ticket.ownerId+"\n\n"+transcript,"utf8"),{
        name:"nexora-ticket-"+ticket.id.slice(-8)+".txt"
      });
      await interaction.editReply({content:"Transcript exported from the latest 100 messages.",files:[file]});return;
    }
  }
};
export default command;
