import {ChannelType,EmbedBuilder,SlashCommandBuilder,type GuildMember} from "discord.js";
import {PermissionSubjectType} from "@prisma/client";
import type {Command} from "../../types/command.js";
import {canManageGuildAdmins} from "../../services/permissionService.js";
import {recordOwnerAction} from "../../services/auditService.js";
import {buildAdminPanel} from "../../handlers/adminPanel.js";

const permissionChoices=[
  ["admin.manage","Manage delegated NEXORA admin functions"],
  ["moderation.manage","Manage moderation features"],
  ["security.view","View security events and logs"],
  ["security.manage","Configure server security"],
  ["community.manage","Manage community features"],
  ["tickets.manage","Manage support tickets"],
  ["automation.manage","Manage server automations"],
  ["settings.manage","Manage NEXORA server settings"]
] as const;

const data=new SlashCommandBuilder().setName("admin").setDescription("Configure NEXORA administrators for this server.")
  .addSubcommand(s=>s.setName("setup").setDescription("Initialize NEXORA server administration settings."))
  .addSubcommand(s=>s.setName("panel").setDescription("Open the server administrator panel."))
  .addSubcommand(s=>s.setName("add-user").setDescription("Add a user to this server's NEXORA admin list.").addUserOption(o=>o.setName("user").setDescription("User to add.").setRequired(true)))
  .addSubcommand(s=>s.setName("remove-user").setDescription("Remove a user from this server's NEXORA admin list.").addUserOption(o=>o.setName("user").setDescription("User to remove.").setRequired(true)))
  .addSubcommand(s=>s.setName("add-role").setDescription("Add a role to this server's NEXORA admin list.").addRoleOption(o=>o.setName("role").setDescription("Role to add.").setRequired(true)))
  .addSubcommand(s=>s.setName("remove-role").setDescription("Remove a role from this server's NEXORA admin list.").addRoleOption(o=>o.setName("role").setDescription("Role to remove.").setRequired(true)))
  .addSubcommand(s=>s.setName("permissions").setDescription("Grant or revoke a granular NEXORA permission.")
    .addStringOption(o=>o.setName("action").setDescription("Grant or revoke.").setRequired(true).addChoices({name:"Grant",value:"grant"},{name:"Revoke",value:"revoke"}))
    .addStringOption(o=>o.setName("subject-type").setDescription("Whether the target is a user or role.").setRequired(true).addChoices({name:"User",value:"USER"},{name:"Role",value:"ROLE"}))
    .addStringOption(o=>o.setName("subject-id").setDescription("Discord user or role ID.").setRequired(true))
    .addStringOption(o=>o.setName("permission").setDescription("Permission key.").setRequired(true).addChoices(...permissionChoices.map(([value,name])=>({name,value})))))
  .addSubcommand(s=>s.setName("list").setDescription("List configured administrators and permission grants."))
  .addSubcommand(s=>s.setName("logs").setDescription("View recent NEXORA administration changes for this server."))
  .addSubcommand(s=>s.setName("set-log-channel").setDescription("Set the channel used for moderation case logs.")
    .addChannelOption(o=>o.setName("channel").setDescription("Text channel for moderation logs.").addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(s=>s.setName("reset").setDescription("Remove NEXORA admin assignments and permission grants.")
    .addBooleanOption(o=>o.setName("confirm").setDescription("Confirm removal of all NEXORA admin configuration.").setRequired(true)));

const command:Command={
  data,description:"Configure this server's NEXORA admins, roles, permissions and log channel.",access:"public",
  async execute(interaction,context) {
    if(!interaction.inCachedGuild()) {await interaction.reply({content:"Run this command inside a server where NEXORA is present.",ephemeral:true});return;}
    const authority=await canManageGuildAdmins(context.db,{
      userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member as GuildMember
    });
    if(!authority.allowed||!authority.guildDbId) {
      await interaction.reply({content:"Only the server owner, a member with Discord's Manage Server permission, or an explicitly delegated NEXORA admin manager can change this configuration.",ephemeral:true});return;
    }
    const guildDbId=authority.guildDbId;
    const sub=interaction.options.getSubcommand();
    const writeAudit=async(action:string,targetId?:string)=>recordOwnerAction(context.db,context.logger,{
      actorId:interaction.user.id,action:"GUILD_ADMIN_"+action,guildId:interaction.guildId,targetId,metadata:{authority:authority.authority}
    });

    if(sub==="setup") {
      await context.db.guildSettings.upsert({where:{guildId:guildDbId},create:{guildId:guildDbId},update:{}});
      await writeAudit("SETUP");
      await interaction.reply({content:"NEXORA administration is initialized for this server. Configure administrators using /admin add-user or /admin add-role.",ephemeral:true});return;
    }
    if(sub==="panel") {
      await interaction.reply({...await buildAdminPanel(context.db,interaction.guildId,interaction.user.id),ephemeral:true});return;
    }
    if(sub==="set-log-channel") {
      const channel=interaction.options.getChannel("channel",true);
      await context.db.guildSettings.upsert({
        where:{guildId:guildDbId},create:{guildId:guildDbId,logChannelId:channel.id},update:{logChannelId:channel.id}
      });
      await writeAudit("SET_LOG_CHANNEL",channel.id);
      await interaction.reply({content:"Moderation case logs will be sent to <#"+channel.id+"> when NEXORA has permission to post there.",ephemeral:true});return;
    }
    if(sub==="list") {
      const [users,roles,grants]=await Promise.all([
        context.db.guildAdminUser.findMany({where:{guildId:guildDbId}}),
        context.db.guildAdminRole.findMany({where:{guildId:guildDbId}}),
        context.db.guildAdminPermission.findMany({where:{guildId:guildDbId}})
      ]);
      const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Server Administrators")
        .addFields(
          {name:"Users",value:users.length?users.map(x=>"<@"+x.userId+">").join("\n").slice(0,1000):"None",inline:true},
          {name:"Roles",value:roles.length?roles.map(x=>"<@&"+x.roleId+">").join("\n").slice(0,1000):"None",inline:true},
          {name:"Permission grants",value:grants.length?grants.map(x=>x.permission+" → "+(x.subjectType==="USER"?"<@"+x.subjectId+">":"<@&"+x.subjectId+">")).join("\n").slice(0,1000):"None",inline:false}
        );
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="add-user"||sub==="remove-user") {
      const user=interaction.options.getUser("user",true);
      if(user.bot) {await interaction.reply({content:"Bot accounts cannot be added as NEXORA server administrators.",ephemeral:true});return;}
      if(sub==="add-user") await context.db.guildAdminUser.upsert({
        where:{guildId_userId:{guildId:guildDbId,userId:user.id}},create:{guildId:guildDbId,userId:user.id},update:{}
      });
      else await context.db.guildAdminUser.deleteMany({where:{guildId:guildDbId,userId:user.id}});
      await writeAudit(sub.toUpperCase(),user.id);
      await interaction.reply({content:"<@"+user.id+"> "+(sub==="add-user"?"was added to":"was removed from")+" this server's NEXORA admin users.",ephemeral:true});return;
    }
    if(sub==="add-role"||sub==="remove-role") {
      const role=interaction.options.getRole("role",true);
      if(role.id===interaction.guild.id||("managed" in role&&role.managed)) {
        await interaction.reply({content:"@everyone and integration-managed roles cannot be assigned as NEXORA administrator roles.",ephemeral:true});return;
      }
      if(sub==="add-role") await context.db.guildAdminRole.upsert({
        where:{guildId_roleId:{guildId:guildDbId,roleId:role.id}},create:{guildId:guildDbId,roleId:role.id},update:{}
      });
      else await context.db.guildAdminRole.deleteMany({where:{guildId:guildDbId,roleId:role.id}});
      await writeAudit(sub.toUpperCase(),role.id);
      await interaction.reply({content:role.toString()+" "+(sub==="add-role"?"was added to":"was removed from")+" this server's NEXORA admin roles.",ephemeral:true});return;
    }
    if(sub==="permissions") {
      const action=interaction.options.getString("action",true);
      const subjectType=interaction.options.getString("subject-type",true) as "USER"|"ROLE";
      const subjectId=interaction.options.getString("subject-id",true).trim();
      const permission=interaction.options.getString("permission",true);
      if(!/^\d{17,20}$/.test(subjectId)) {await interaction.reply({content:"Enter a valid Discord user or role ID.",ephemeral:true});return;}
      if(authority.authority==="delegated"&&permission==="admin.manage") {
        await interaction.reply({content:"Only the guild owner or a member with Discord Manage Server permission can grant or revoke admin.manage.",ephemeral:true});return;
      }
      const where={guildId_subjectType_subjectId_permission:{guildId:guildDbId,subjectType:subjectType as PermissionSubjectType,subjectId,permission}};
      if(action==="grant") await context.db.guildAdminPermission.upsert({where,create:{guildId:guildDbId,subjectType:subjectType as PermissionSubjectType,subjectId,permission},update:{}});
      else await context.db.guildAdminPermission.deleteMany({where:{guildId:guildDbId,subjectType:subjectType as PermissionSubjectType,subjectId,permission}});
      await writeAudit("PERMISSION_"+action.toUpperCase(),subjectId);
      await interaction.reply({content:"Permission "+permission+" was "+(action==="grant"?"granted to ":"revoked from ")+(subjectType==="USER"?"user ":"role ")+subjectId+".",ephemeral:true});return;
    }
    if(sub==="logs") {
      const records=await context.db.ownerAuditLog.findMany({where:{guildId:guildDbId,action:{startsWith:"GUILD_ADMIN_"}},orderBy:{createdAt:"desc"},take:12});
      const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Server Admin Logs")
        .setDescription(records.length?records.map(x=>"• <t:"+Math.floor(x.createdAt.getTime()/1000)+":R> **"+x.action+"** by <@"+x.actorId+">"+(x.targetId?" · "+x.targetId:"")).join("\n").slice(0,4000):"No NEXORA admin changes recorded.");
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="reset") {
      if(authority.authority==="delegated") {
        await interaction.reply({content:"Only the server owner or a Discord Manage Server administrator can reset all NEXORA admin settings.",ephemeral:true});return;
      }
      if(!interaction.options.getBoolean("confirm",true)) {
        await interaction.reply({content:"Reset cancelled. Set confirm:true to remove NEXORA admin assignments and permission grants.",ephemeral:true});return;
      }
      await context.db.$transaction([
        context.db.guildAdminPermission.deleteMany({where:{guildId:guildDbId}}),
        context.db.guildAdminUser.deleteMany({where:{guildId:guildDbId}}),
        context.db.guildAdminRole.deleteMany({where:{guildId:guildDbId}})
      ]);
      await writeAudit("RESET");
      await interaction.reply({content:"All NEXORA admin assignments and permission grants for this server have been reset. Discord roles and permissions were not changed.",ephemeral:true});return;
    }
  }
};
export default command;
