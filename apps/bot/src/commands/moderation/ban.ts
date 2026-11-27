import {PermissionFlagsBits,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
import {fetchModerationTarget,recordModerationAction,moderationSuccessMessage} from "../../services/moderationService.js";
const data=new SlashCommandBuilder().setName("ban").setDescription("Ban a member from this server.")
  .addUserOption(o=>o.setName("user").setDescription("User to ban.").setRequired(true))
  .addStringOption(o=>o.setName("reason").setDescription("Reason for the ban.").setMaxLength(500).setRequired(false))
  .addIntegerOption(o=>o.setName("delete-message-seconds").setDescription("Delete recent message history (0–604800 seconds).").setMinValue(0).setMaxValue(604800).setRequired(false));
export default createModerationCommand(data,"Ban a server member.",PermissionFlagsBits.BanMembers,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const reason=interaction.options.getString("reason")??undefined;
  if(user.id===runtime.guild.ownerId||user.id===runtime.botMember.id) {
    await interaction.reply({content:"The server owner and NEXORA bot account cannot be banned.",ephemeral:true});return;
  }
  const target=await runtime.guild.members.fetch(user.id).catch(()=>null);
  if(target&&target.roles.highest.position>=runtime.botMember.roles.highest.position) {
    await interaction.reply({content:"NEXORA's highest role must be above the target's highest role. No ban was performed.",ephemeral:true});return;
  }
  const deleteMessageSeconds=interaction.options.getInteger("delete-message-seconds")??0;
  await runtime.guild.members.ban(user.id,{reason:(reason??"No reason provided.").slice(0,500),deleteMessageSeconds});
  const caseNumber=await recordModerationAction(context,runtime,{targetId:user.id,action:"BAN",reason,metadata:{deleteMessageSeconds}});
  await interaction.reply({content:moderationSuccessMessage("Ban",user.id,caseNumber),ephemeral:true});
});
