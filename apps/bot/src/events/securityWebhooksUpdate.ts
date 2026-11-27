import {Events,type Guild} from "discord.js";
import type {BotContext} from "../types/context.js";
import {trackSecurityAction} from "../services/securityMonitor.js";
const event={
  name:Events.WebhooksUpdate,
  async execute(channel:{id:string;guild:Guild},context:BotContext) {
    // Discord's webhook update gateway event does not identify the acting user;
    // this is stored as an unattributed signal and cannot trigger actor punishment.
    await trackSecurityAction(channel.guild,context,"WEBHOOK_ACTIVITY",channel.id);
  }
};
export default event;
