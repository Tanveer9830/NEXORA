import type {SlashCommandBuilder,ChatInputCommandInteraction} from "discord.js";
import type {BotContext} from "./context.js";
import type {AccessLevel} from "../services/authorization.js";

export type CommandSlashData=Pick<SlashCommandBuilder,"name"|"toJSON">;
export interface Command {
  data:CommandSlashData;
  description:string;
  access?:AccessLevel;
  permission?:string;
  execute(interaction:ChatInputCommandInteraction,context:BotContext):Promise<void>;
}
