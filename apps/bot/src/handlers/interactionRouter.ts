import {MessageFlags,type Interaction} from "discord.js";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
import {checkCommandPermission} from "../services/permissionService.js";
import {recordOwnerAction} from "../services/auditService.js";
export async function routeInteraction(interaction:Interaction,context:BotContext):Promise<void> {
  if(interaction.isChatInputCommand()) {
    const command=context.commands.get(interaction.commandName);
    if(!command) {await interaction.reply({content:"That command is not available.",flags:MessageFlags.Ephemeral});return;}
    try {
      const auth=await checkCommandPermission(context.db,{
        userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild?.ownerId??null,
        member:interaction.inCachedGuild()?interaction.member:null,
        access:command.access??"public",permission:command.permission
      });
      if(!auth.allowed) {await interaction.reply({content:"You do not have permission to use this command.",flags:MessageFlags.Ephemeral});return;}
      if(config.ownerIds.has(interaction.user.id)) {
        // Audit persistence must never turn into an application-level owner denial.
        try {
          await recordOwnerAction(context.db,context.logger,{actorId:interaction.user.id,action:"COMMAND_EXECUTED",guildId:interaction.guildId,metadata:{command:interaction.commandName}});
        } catch(auditError) {
          context.logger.error({err:auditError,command:interaction.commandName},"Owner audit write failed; continuing authorized command");
        }
      }
      await command.execute(interaction,context);
    } catch(error) {
      context.logger.error({err:error,command:interaction.commandName,userId:interaction.user.id,guildId:interaction.guildId},"Slash command execution failed");
      const response={content:"The command could not be completed. Please try again later.",flags:MessageFlags.Ephemeral};
      if(interaction.replied||interaction.deferred) await interaction.followUp(response);
      else await interaction.reply(response);
    }
    return;
  }
  if(interaction.isButton()||interaction.isAnySelectMenu()||interaction.isModalSubmit()) {
    await interaction.reply({content:"This interaction is expired or not registered.",flags:MessageFlags.Ephemeral});
  }
}
