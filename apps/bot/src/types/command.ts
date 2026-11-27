import type { SlashCommandBuilder,ChatInputCommandInteraction } from "discord.js";
import type { BotContext } from "./context.js";
import type { AccessLevel } from "../services/authorization.js";
export interface Command {
  data:SlashCommandBuilder; description:string; access?:AccessLevel; permission?:string;
  execute(interaction:ChatInputCommandInteraction,context:BotContext):Promise<void>;
}
