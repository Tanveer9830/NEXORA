import {Events,type Client} from "discord.js";
import type {BotContext} from "../types/context.js";
const event={
  name:Events.ClientReady,once:true,
  execute(client:Client,context:BotContext) {
    context.logger.info({botUser:client.user?.tag,guildCount:client.guilds.cache.size,commandCount:context.commands.size},"NEXORA is ready");
  }
};
export default event;
