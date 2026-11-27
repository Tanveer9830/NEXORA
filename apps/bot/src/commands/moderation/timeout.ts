import {PermissionFlagsBits,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {fetchModerationTarget,recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
import {isValidTimeoutSeconds} from "../../security/moderationRules.js";
const data=new SlashCommandBuilder().setName("timeout").setDescription("Temporarily timeout a server member.")
  .addUserOption(o=>o.setName("user").setDescription("User to timeout.").setRequired(true))
  .addIntegerOption(o=>o.setName("duration-seconds").setDescription("Duration in seconds (60–2419200).").setMinValue(60).setMaxValue(2419200).setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Reason for the timeout.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Timeout a member for 60 seconds to 28 days.",PermissionFlagsBits.ModerateMembers,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const target=await fetchModerationTarget(interaction,runtime,user.id);
  if(!target)return;
  const seconds=interaction.options.getInteger("duration-seconds",true);
  if(!isValidTimeoutSeconds(seconds)) {await interaction.reply({content:"Timeout duration must be between 60 seconds and 28 days.",ephemeral:true});return;}
  const reason=interaction.options.getString("reason")??undefined;
  await target.timeout(seconds*1000,reason);
  const expiresAt=new Date(Date.now()+seconds*1000);
  const caseNumber=await recordModerationAction(context,runtime,{targetId:user.id,action:"TIMEOUT",reason,durationSeconds:seconds,expiresAt});
  await interaction.reply({content:moderationSuccessMessage("Timeout",user.id,caseNumber)+" Duration: "+seconds+" seconds.",ephemeral:true});
});
