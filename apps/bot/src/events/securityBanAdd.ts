import {Events,type GuildBan} from "discord.js";
import type {BotContext} from "../types/context.js";
import {trackSecurityAction} from "../services/securityMonitor.js";
const event={
  name:Events.GuildBanAdd,
  async execute(ban:GuildBan,context:BotContext) {
    await trackSecurityAction(ban.guild,context,"MEMBER_BAN",ban.user.id);
  }
};
export default event;
