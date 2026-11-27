import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
import {canManageGuildPermission} from "../../services/permissionService.js";

const data=new SlashCommandBuilder().setName("security").setDescription("Manage this server's defensive security settings.")
  .addSubcommandGroup(group=>group.setName("whitelist").setDescription("Manage trusted users for anti-nuke detection.")
    .addSubcommand(s=>s.setName("add").setDescription("Trust a user for this server's incident thresholds.")
      .addUserOption(o=>o.setName("user").setDescription("User to trust.").setRequired(true))
      .addStringOption(o=>o.setName("reason").setDescription("Why this user is trusted.").setMaxLength(200).setRequired(false)))
    .addSubcommand(s=>s.setName("remove").setDescription("Remove a user's trusted status.")
      .addUserOption(o=>o.setName("user").setDescription("User to remove.").setRequired(true)))
    .addSubcommand(s=>s.setName("list").setDescription("List this server's trusted users."))
    .addSubcommand(s=>s.setName("check").setDescription("Check whether a user is trusted.")
      .addUserOption(o=>o.setName("user").setDescription("User to check.").setRequired(true))));

const command:Command={
  data,description:"Manage the per-server anti-nuke trusted-user list.",access:"public",
  async execute(interaction,context) {
    if(!interaction.inCachedGuild()) {
      await interaction.reply({content:"Run this command inside a server where NEXORA is present.",ephemeral:true});return;
    }
    const access=await canManageGuildPermission(context.db,{
      userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,
      member:interaction.member,permission:"security.manage"
    });
    if(!access.allowed||!access.guildDbId) {
      await interaction.reply({content:"You need the server owner, Discord Manage Server, or a NEXORA admin grant for security.manage.",ephemeral:true});return;
    }
    const guildDbId=access.guildDbId;
    const sub=interaction.options.getSubcommand();

    if(sub==="add") {
      const user=interaction.options.getUser("user",true);
      if(user.bot) {await interaction.reply({content:"Bot accounts cannot be added to the trusted-user list.",ephemeral:true});return;}
      const reason=interaction.options.getString("reason");
      await context.db.trustedUser.upsert({
        where:{guildId_userId:{guildId:guildDbId,userId:user.id}},
        create:{guildId:guildDbId,userId:user.id,addedBy:interaction.user.id,reason},
        update:{addedBy:interaction.user.id,reason}
      });
      await context.db.ownerAuditLog.create({data:{
        guildId:guildDbId,actorId:interaction.user.id,action:"SECURITY_TRUSTED_USER_ADDED",targetId:user.id,
        metadata:reason?{reason}:{}
      }});
      await interaction.reply({content:"<@"+user.id+"> is now trusted for this server's NEXORA anti-nuke thresholds. This does not grant Discord permissions or bot-owner authority.",ephemeral:true});return;
    }
    if(sub==="remove") {
      const user=interaction.options.getUser("user",true);
      await context.db.trustedUser.deleteMany({where:{guildId:guildDbId,userId:user.id}});
      await context.db.ownerAuditLog.create({data:{guildId:guildDbId,actorId:interaction.user.id,action:"SECURITY_TRUSTED_USER_REMOVED",targetId:user.id}});
      await interaction.reply({content:"<@"+user.id+"> was removed from this server's trusted-user list.",ephemeral:true});return;
    }
    if(sub==="list") {
      const users=await context.db.trustedUser.findMany({where:{guildId:guildDbId},orderBy:{createdAt:"asc"},take:25});
      const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Trusted Users")
        .setDescription(users.length?users.map(row=>"<@"+row.userId+"> · added by <@"+row.addedBy+">"+(row.reason?" · "+row.reason:"")).join("\n").slice(0,4000):"No server-specific trusted users configured.")
        .setFooter({text:"Trusted status only affects NEXORA's burst detection; it grants no Discord permissions."});
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(sub==="check") {
      const user=interaction.options.getUser("user",true);
      const trusted=await context.db.trustedUser.findUnique({where:{guildId_userId:{guildId:guildDbId,userId:user.id}}});
      await interaction.reply({content:"<@"+user.id+"> is "+(trusted?"on":"not on")+" this server's NEXORA trusted-user list.",ephemeral:true});return;
    }
  }
};
export default command;
