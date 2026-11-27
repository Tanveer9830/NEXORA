import {ChannelType,PermissionFlagsBits,SlashCommandBuilder,TextChannel} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {recordModerationAction} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("slowmode").setDescription("Set a text channel's slowmode.")
  .addIntegerOption(o=>o.setName("seconds").setDescription("Slowmode delay in seconds (0–21600).").setMinValue(0).setMaxValue(21600).setRequired(true))
  .addChannelOption(o=>o.setName("channel").setDescription("Channel to change; defaults to the current channel.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(false))
  .addStringOption(o=>o.setName("reason").setDescription("Configuration reason.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Configure channel slowmode.",PermissionFlagsBits.ManageChannels,async(interaction,runtime,context)=>{
  const selected=interaction.options.getChannel("channel")??interaction.channel;
  if(!selected||!selected.isTextBased()||!("setRateLimitPerUser" in selected)) {
    await interaction.reply({content:"Choose a supported text or announcement channel.",ephemeral:true});return;
  }
  if(!runtime.botMember.permissionsIn(selected).has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({content:"NEXORA lacks Manage Channels permission in that channel.",ephemeral:true});return;
  }
  const seconds=interaction.options.getInteger("seconds",true);
  const reason=interaction.options.getString("reason")??undefined;
  await (selected as TextChannel).setRateLimitPerUser(seconds,reason);
  const caseNumber=await recordModerationAction(context,runtime,{targetId:selected.id,action:"SLOWMODE",reason,metadata:{seconds}});
  await interaction.reply({content:"Slowmode for <#"+selected.id+"> set to "+seconds+" seconds."+(caseNumber===null?" Case logging failed.":" Case #"+caseNumber+"."),ephemeral:true});
});
