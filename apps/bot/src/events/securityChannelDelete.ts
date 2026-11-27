import {Events,type Guild} from "discord.js";
import type {BotContext} from "../types/context.js";
import {trackSecurityAction} from "../services/securityMonitor.js";
const event={
  name:Events.ChannelDelete,
  async execute(channel:{id:string;guild:Guild},context:BotContext) {
    await trackSecurityAction(channel.guild,context,"CHANNEL_DELETE",channel.id);
  }
};
export default event;
