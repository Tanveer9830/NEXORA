import {ChannelType,PermissionFlagsBits,SlashCommandBuilder,TextChannel} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {recordModerationAction} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("purge").setDescription("Bulk-delete recent messages from a text channel.")
  .addIntegerOption(o=>o.setName("amount").setDescription("Number of messages (1–100).").setMinValue(1).setMaxValue(100).setRequired(true))
  .addChannelOption(o=>o.setName("channel").setDescription("Channel to clear; defaults to the current channel.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(false));
export default createModerationCommand(data,"Bulk-delete up to 100 recent messages.",PermissionFlagsBits.ManageMessages,async(interaction,runtime,context)=>{
  const selected=interaction.options.getChannel("channel")??interaction.channel;
  if(!selected||!selected.isTextBased()||!("bulkDelete" in selected)) {
    await interaction.reply({content:"Choose a supported text or announcement channel.",ephemeral:true});return;
  }
  if(!runtime.botMember.permissionsIn(selected).has(PermissionFlagsBits.ManageMessages)) {
    await interaction.reply({content:"NEXORA lacks Manage Messages permission in that channel.",ephemeral:true});return;
  }
  const amount=interaction.options.getInteger("amount",true);
  const deleted=await (selected as TextChannel).bulkDelete(amount,true);
  const caseNumber=await recordModerationAction(context,runtime,{targetId:selected.id,action:"PURGE",metadata:{requested:amount,deleted:deleted.size}});
  await interaction.reply({content:"Deleted "+deleted.size+" recent messages from <#"+selected.id+">."+(caseNumber===null?" Case logging failed.":" Case #"+caseNumber+"."),ephemeral:true});
});
