import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
const data=new SlashCommandBuilder().setName("modlogs").setDescription("View recent moderation cases in this server.")
  .addUserOption(o=>o.setName("user").setDescription("Optionally filter by a target user.").setRequired(false));
export default createModerationCommand(data,"View this server's moderation case history.",undefined,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user");
  const cases=await context.db.moderationCase.findMany({
    where:{guildId:runtime.guildDbId,...(user?{targetId:user.id}:{})},orderBy:{createdAt:"desc"},take:15
  });
  const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Moderation Logs")
    .setDescription(cases.length?cases.map(row=>"**#"+row.caseNumber+" "+row.action+"** · <@"+row.targetId+"> · staff <@"+row.moderatorId+">\n"+(row.reason??"No reason recorded")+" · <t:"+Math.floor(row.createdAt.getTime()/1000)+":R>").join("\n\n").slice(0,4000):"No moderation cases found.");
  await interaction.reply({embeds:[embed],ephemeral:true});
});
