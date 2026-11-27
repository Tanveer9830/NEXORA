import {PermissionFlagsBits,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("unban").setDescription("Remove a user's server ban.")
  .addStringOption(o=>o.setName("user-id").setDescription("Discord user ID to unban.").setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Reason for the unban.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Unban a Discord user.",PermissionFlagsBits.BanMembers,async(interaction,runtime,context)=>{
  const userId=interaction.options.getString("user-id",true).trim();
  if(!/^\d{17,20}$/.test(userId)) {await interaction.reply({content:"Enter a valid Discord user ID.",ephemeral:true});return;}
  if(userId===runtime.guild.ownerId||userId===runtime.botMember.id) {await interaction.reply({content:"This user cannot be unbanned through NEXORA.",ephemeral:true});return;}
  const reason=interaction.options.getString("reason")??undefined;
  await runtime.guild.bans.remove(userId,(reason??"No reason provided.").slice(0,500));
  const caseNumber=await recordModerationAction(context,runtime,{targetId:userId,action:"UNBAN",reason});
  await interaction.reply({content:moderationSuccessMessage("Unban",userId,caseNumber),ephemeral:true});
});
