import {SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("warn").setDescription("Record a warning for a user.")
  .addUserOption(o=>o.setName("user").setDescription("User to warn.").setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Warning reason.").setMaxLength(500).setRequired(true));
export default createModerationCommand(data,"Record a moderation warning.",undefined,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const reason=interaction.options.getString("reason",true);
  if(user.bot) {await interaction.reply({content:"Bot accounts cannot receive NEXORA warnings.",ephemeral:true});return;}
  const caseNumber=await recordModerationAction(context,runtime,{targetId:user.id,action:"WARN",reason});
  await interaction.reply({content:moderationSuccessMessage("Warning",user.id,caseNumber),ephemeral:true});
});
