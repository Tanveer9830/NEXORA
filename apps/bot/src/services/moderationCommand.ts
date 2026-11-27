import type {ChatInputCommandInteraction,PermissionResolvable} from "discord.js";
import type {Command,CommandSlashData} from "../types/command.js";
import type {BotContext} from "../types/context.js";
import {prepareModeration,type ModerationRuntime} from "./moderationService.js";

type ModerationExecutor=(interaction:ChatInputCommandInteraction,runtime:ModerationRuntime,context:BotContext)=>Promise<void>;
export function createModerationCommand(
  data:CommandSlashData,
  description:string,
  requiredBotPermission:PermissionResolvable|undefined,
  execute:ModerationExecutor
):Command {
  return {
    data,description,access:"public",
    async execute(interaction,context) {
      const runtime=await prepareModeration(interaction,context,requiredBotPermission);
      if(!runtime)return;
      await execute(interaction,runtime,context);
    }
  };
}
