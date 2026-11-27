import {PermissionFlagsBits,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {fetchModerationTarget,recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("untimeout").setDescription("Remove a member's active timeout.")
  .addUserOption(o=>o.setName("user").setDescription("User to un-timeout.").setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Reason for removing the timeout.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Remove a member's timeout.",PermissionFlagsBits.ModerateMembers,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const target=await fetchModerationTarget(interaction,runtime,user.id);
  if(!target)return;
  const reason=interaction.options.getString("reason")??undefined;
  await target.timeout(null,reason);
  const caseNumber=await recordModerationAction(context,runtime,{targetId:user.id,action:"UNTIMEOUT",reason});
  await interaction.reply({content:moderationSuccessMessage("Timeout removal",user.id,caseNumber),ephemeral:true});
});
