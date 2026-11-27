import {ChannelType,PermissionFlagsBits,SlashCommandBuilder,TextChannel} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {recordModerationAction} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("lock").setDescription("Prevent members from sending messages in a text channel.")
  .addChannelOption(o=>o.setName("channel").setDescription("Channel to lock; defaults to the current channel.").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement).setRequired(false))
  .addStringOption(o=>o.setName("reason").setDescription("Lock reason.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Lock a text channel for the @everyone role.",PermissionFlagsBits.ManageChannels,async(interaction,runtime,context)=>{
  const selected=interaction.options.getChannel("channel")??interaction.channel;
  if(!selected||!selected.isTextBased()||!("permissionOverwrites" in selected)) {
    await interaction.reply({content:"Choose a supported text or announcement channel.",ephemeral:true});return;
  }
  if(!runtime.botMember.permissionsIn(selected).has(PermissionFlagsBits.ManageChannels)) {
    await interaction.reply({content:"NEXORA lacks Manage Channels permission in that channel.",ephemeral:true});return;
  }
  const reason=interaction.options.getString("reason")??undefined;
  await (selected as TextChannel).permissionOverwrites.edit(runtime.guild.roles.everyone,{SendMessages:false},{reason});
  const caseNumber=await recordModerationAction(context,runtime,{targetId:selected.id,action:"LOCK",reason});
  await interaction.reply({content:"Locked <#"+selected.id+"> for @everyone."+(caseNumber===null?" Case logging failed.":" Case #"+caseNumber+"."),ephemeral:true});
});
