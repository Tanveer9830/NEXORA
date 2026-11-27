import {PermissionFlagsBits,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {fetchModerationTarget,recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("kick").setDescription("Kick a member from this server.")
  .addUserOption(o=>o.setName("user").setDescription("User to kick.").setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Reason for the kick.").setMaxLength(500).setRequired(false));
export default createModerationCommand(data,"Kick a server member.",PermissionFlagsBits.KickMembers,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const target=await fetchModerationTarget(interaction,runtime,user.id);
  if(!target)return;
  const reason=interaction.options.getString("reason")??undefined;
  await target.kick(reason);
  const caseNumber=await recordModerationAction(context,runtime,{targetId:user.id,action:"KICK",reason});
  await interaction.reply({content:moderationSuccessMessage("Kick",user.id,caseNumber),ephemeral:true});
});
