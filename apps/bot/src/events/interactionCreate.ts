import {Events,type Interaction} from "discord.js";
import type {BotContext} from "../types/context.js";
import {routeInteraction} from "../handlers/interactionRouter.js";
const event={
  name:Events.InteractionCreate,
  async execute(interaction:Interaction,context:BotContext) {await routeInteraction(interaction,context);}
};
export default event;
