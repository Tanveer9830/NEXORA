import type {ButtonInteraction} from "discord.js";
import type {BotContext} from "../types/context.js";
import {claimTicket,closeTicket,createTicketFromButton} from "../services/ticketService.js";

export async function handleTicketButton(interaction:ButtonInteraction,context:BotContext):Promise<boolean> {
  const parts=interaction.customId.split(":");
  if(parts[0]!=="nexora"||parts[1]!=="ticket")return false;
  const action=parts[2];
  const channelId=parts[3];
  if(action==="open") {
    await createTicketFromButton(interaction,context);
    return true;
  }
  if(!channelId) {
    await interaction.reply({content:"This ticket control is invalid or expired.",ephemeral:true});
    return true;
  }
  if(action==="claim") {
    await claimTicket(interaction,context,channelId);
    return true;
  }
  if(action==="close") {
    await closeTicket(interaction,context,channelId);
    return true;
  }
  await interaction.reply({content:"This ticket control is expired or not registered.",ephemeral:true});
  return true;
}
