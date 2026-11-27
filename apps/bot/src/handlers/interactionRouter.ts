import {MessageFlags,type Interaction} from "discord.js";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
import {checkCommandPermission,canManageGuildAdmins} from "../services/permissionService.js";
import {recordOwnerAction} from "../services/auditService.js";
import {buildOwnerPanel} from "./ownerPanel.js";
import {buildAdminPanel} from "./adminPanel.js";
import {handleTicketButton} from "./ticketInteractions.js";

export async function routeInteraction(interaction:Interaction,context:BotContext):Promise<void> {
  if(interaction.isChatInputCommand()) {
    const command=context.commands.get(interaction.commandName);
    if(!command) {await interaction.reply({content:"That command is not available.",flags:MessageFlags.Ephemeral});return;}
    try {
      const isOwner=config.ownerIds.has(interaction.user.id);
      if(!isOwner) {
        try {
          const maintenance=(await context.redis.get("nexora:maintenance"))==="true";
          if(maintenance&&![ "ping","help" ].includes(interaction.commandName)) {
            await interaction.reply({content:"NEXORA is in maintenance mode. Please try again later.",ephemeral:true});return;
          }
        } catch(error) {context.logger.warn({err:error},"Could not read maintenance state; continuing normal command routing");}
      }
      const auth=await checkCommandPermission(context.db,{
        userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild?.ownerId??null,
        member:interaction.inCachedGuild()?interaction.member:null,
        access:command.access??"public",permission:command.permission
      });
      if(!auth.allowed) {await interaction.reply({content:"You do not have permission to use this command.",flags:MessageFlags.Ephemeral});return;}
      if(isOwner) {
        try {await recordOwnerAction(context.db,context.logger,{actorId:interaction.user.id,action:"COMMAND_EXECUTED",guildId:interaction.guildId,metadata:{command:interaction.commandName}});}
        catch(auditError) {context.logger.error({err:auditError,command:interaction.commandName},"Owner audit write failed; continuing authorized command");}
      }
      await command.execute(interaction,context);
    } catch(error) {
      context.logger.error({err:error,command:interaction.commandName,userId:interaction.user.id,guildId:interaction.guildId},"Slash command execution failed");
      const response={content:"The command could not be completed. Please try again later.",ephemeral:true};
      if(interaction.replied||interaction.deferred) await interaction.followUp(response);
      else await interaction.reply(response);
    }
    return;
  }

  if(interaction.isButton()) {
    if(await handleTicketButton(interaction,context))return;
    const parts=interaction.customId.split(":");
    if(parts[0]==="nexora"&&parts[1]==="owner") {
      const sessionOwnerId=parts[2];
      const page=parts[3];
      if(!sessionOwnerId||interaction.user.id!==sessionOwnerId||!config.ownerIds.has(interaction.user.id)) {
        await interaction.reply({content:"This private owner panel does not belong to you.",ephemeral:true});return;
      }
      const selected=page==="servers"||page==="audit"?page:"overview";
      await interaction.update(buildOwnerPanel(context,interaction.user.id,selected));
      return;
    }
    if(parts[0]==="nexora"&&parts[1]==="admin") {
      const guildId=parts[2];
      const sessionUserId=parts[3];
      if(!guildId||!sessionUserId||interaction.user.id!==sessionUserId||interaction.guildId!==guildId||!interaction.inCachedGuild()) {
        await interaction.reply({content:"This server administrator panel does not belong to you.",ephemeral:true});return;
      }
      const authority=await canManageGuildAdmins(context.db,{
        userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,member:interaction.member
      });
      if(!authority.allowed) {
        await interaction.reply({content:"Your NEXORA admin-panel access has been revoked or is no longer valid.",ephemeral:true});return;
      }
      await interaction.update(await buildAdminPanel(context.db,interaction.guildId,interaction.user.id));
      return;
    }
    await interaction.reply({content:"This interaction is expired or not registered.",flags:MessageFlags.Ephemeral});
    return;
  }

  if(interaction.isAnySelectMenu()||interaction.isModalSubmit()) {
    await interaction.reply({content:"This interaction is expired or not registered.",flags:MessageFlags.Ephemeral});
  }
}
