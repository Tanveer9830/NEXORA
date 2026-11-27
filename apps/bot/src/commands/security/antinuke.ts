import {EmbedBuilder,SlashCommandBuilder,ChannelType} from "discord.js";
import {Prisma} from "@prisma/client";
import type {Command} from "../../types/command.js";
import {canManageGuildPermission} from "../../services/permissionService.js";
const data=new SlashCommandBuilder().setName("antinuke").setDescription("Configure NEXORA defensive anti-nuke monitoring.")
  .addSubcommand(s=>s.setName("enable").setDescription("Enable threshold-based monitoring and alerts.")
    .addChannelOption(o=>o.setName("alert-channel").setDescription("Private channel for security alerts.").addChannelTypes(ChannelType.GuildText).setRequired(false)))
  .addSubcommand(s=>s.setName("disable").setDescription("Disable anti-nuke event monitoring."))
  .addSubcommand(s=>s.setName("status").setDescription("View this server's anti-nuke monitoring status."))
  .addSubcommand(s=>s.setName("thresholds").setDescription("Set an event threshold within the detection window.")
    .addStringOption(o=>o.setName("action").setDescription("Which event type to tune.").setRequired(true)
      .addChoices({name:"Channel deletions",value:"channelDelete"},{name:"Role deletions",value:"roleDelete"},{name:"Member bans",value:"memberBan"},{name:"Dangerous role changes",value:"dangerousRoleUpdate"}))
    .addIntegerOption(o=>o.setName("limit").setDescription("Number of actions that trigger an incident (1–20).").setMinValue(1).setMaxValue(20).setRequired(true)))
  .addSubcommand(s=>s.setName("logs").setDescription("View recent security event records."))
  .addSubcommand(s=>s.setName("incidents").setDescription("View recent security incidents."))
  .addSubcommand(s=>s.setName("test").setDescription("Create a harmless test incident record; no Discord action is performed."));
const command:Command={
  data,description:"Configure anti-nuke monitoring, thresholds, logs and incident testing.",access:"public",
  async execute(interaction,context) {
    if(!interaction.inCachedGuild()) {await interaction.reply({content:"Run this command inside a server where NEXORA is present.",ephemeral:true});return;}
    const access=await canManageGuildPermission(context.db,{
      userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member,permission:"security.manage"
    });
    if(!access.allowed||!access.guildDbId) {await interaction.reply({content:"You need the server owner, Discord Manage Server, or a NEXORA admin grant for security.manage.",ephemeral:true});return;}
    const guildDbId=access.guildDbId;
    const sub=interaction.options.getSubcommand();
    if(sub==="enable") {
      const channel=interaction.options.getChannel("alert-channel");
      const alertChannelId=channel?.id??interaction.guild.systemChannelId;
      const settings=await context.db.securitySettings.upsert({
        where:{guildId:guildDbId},
        create:{guildId:guildDbId,enabled:true,responseMode:"ALERT",alertChannelId},
        update:{enabled:true,responseMode:"ALERT",...(alertChannelId?{alertChannelId}:{})}
      });
      await interaction.reply({
        content:"Anti-nuke monitoring is **enabled**. Alerts are set to "+(settings.alertChannelId?"<#"+settings.alertChannelId+">":"no configured channel")+". Monitoring records supported events; it does not automatically punish users or lock the server.",
        ephemeral:true
      });return;
    }
    if(sub==="disable") {
      await context.db.securitySettings.upsert({where:{guildId:guildDbId},create:{guildId:guildDbId,enabled:false},update:{enabled:false}});
      await interaction.reply({content:"Anti-nuke event monitoring is now disabled for this server.",ephemeral:true});return;
    }
    if(sub==="status") {
      const settings=await context.db.securitySettings.findUnique({where:{guildId:guildDbId}});
      const thresholds=(settings?.thresholds??{}) as Prisma.JsonObject;
      const embed=new EmbedBuilder().setColor(settings?.enabled?0x16a34a:0x6b7280).setTitle("NEXORA • Anti-Nuke Status")
        .addFields(
          {name:"Monitoring",value:settings?.enabled?"Enabled":"Disabled",inline:true},
          {name:"Response mode",value:settings?.responseMode??"ALERT",inline:true},
          {name:"Alert channel",value:settings?.alertChannelId?"<#"+settings.alertChannelId+">":"Not configured",inline:true},
          {name:"Detection window",value:String(settings?.windowSeconds??10)+" seconds",inline:true},
          {name:"Channel deletes",value:String(thresholds.channelDelete??3),inline:true},
          {name:"Role deletes",value:String(thresholds.roleDelete??2),inline:true},
          {name:"Member bans",value:String(thresholds.memberBan??5),inline:true},
          {name:"Dangerous role changes",value:String(thresholds.dangerousRoleUpdate??2),inline:true}
        ).setFooter({text:"Actor detection requires the bot's View Audit Log permission."});
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="thresholds") {
      const action=interaction.options.getString("action",true);
      const limit=interaction.options.getInteger("limit",true);
      const existing=await context.db.securitySettings.findUnique({where:{guildId:guildDbId}});
      const current=(existing?.thresholds??{}) as Prisma.JsonObject;
      const thresholds={...current,[action]:limit} as Prisma.InputJsonObject;
      await context.db.securitySettings.upsert({where:{guildId:guildDbId},create:{guildId:guildDbId,thresholds},update:{thresholds}});
      await interaction.reply({content:"Threshold updated: **"+action+"** now triggers an incident at **"+limit+"** actions within the configured detection window.",ephemeral:true});return;
    }
    if(sub==="logs") {
      const events=await context.db.securityEvent.findMany({where:{guildId:guildDbId},orderBy:{createdAt:"desc"},take:12});
      const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Security Event Log")
        .setDescription(events.length?events.map(row=>"• <t:"+Math.floor(row.createdAt.getTime()/1000)+":R> **"+row.eventType+"** · actor: "+(row.actorId??"unattributed")+(row.trusted?" · trusted":"")+" · risk "+row.riskScore).join("\n").slice(0,4000):"No monitored security events recorded.");
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="incidents") {
      const incidents=await context.db.securityIncident.findMany({where:{guildId:guildDbId},orderBy:{createdAt:"desc"},take:12});
      const embed=new EmbedBuilder().setColor(incidents.length?0xef4444:0x16a34a).setTitle("NEXORA • Security Incidents")
        .setDescription(incidents.length?incidents.map(row=>"• <t:"+Math.floor(row.createdAt.getTime()/1000)+":R> **"+row.eventType+"** · actor: "+(row.actorId??"unknown")+" · risk "+row.riskScore+"/100 · "+row.eventCount+" events · "+row.status).join("\n").slice(0,4000):"No threshold incidents recorded.");
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="test") {
      const incident=await context.db.securityIncident.create({data:{
        guildId:guildDbId,incidentKey:"manual-test:"+interaction.id,eventType:"TEST",actorId:interaction.user.id,
        riskScore:0,eventCount:1,summary:"Manual test incident. No moderation or server configuration changes were performed."
      }});
      await context.db.securityEvent.create({data:{
        guildId:guildDbId,incidentId:incident.id,eventType:"TEST",actorId:interaction.user.id,
        trusted:true,riskScore:0,details:{source:"manual_test",destructiveAction:false}
      }});
      await interaction.reply({content:"Test incident created successfully. No Discord actions were performed.",ephemeral:true});return;
    }
  }
};
export default command;
