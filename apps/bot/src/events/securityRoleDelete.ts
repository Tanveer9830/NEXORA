import {Events,type Role} from "discord.js";
import type {BotContext} from "../types/context.js";
import {trackSecurityAction} from "../services/securityMonitor.js";
const event={
  name:Events.GuildRoleDelete,
  async execute(role:Role,context:BotContext) {
    await trackSecurityAction(role.guild,context,"ROLE_DELETE",role.id);
  }
};
export default event;
