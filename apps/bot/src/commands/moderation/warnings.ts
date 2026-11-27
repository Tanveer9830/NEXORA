import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import {createModerationCommand} from "../../services/moderationCommand.js";
const data=new SlashCommandBuilder().setName("warnings").setDescription("View a user's warning history.")
  .addUserOption(o=>o.setName("user").setDescription("User whose warnings to view.").setRequired(true));
export default createModerationCommand(data,"View recorded warnings for a user.",undefined,async(interaction,runtime,context)=>{
  const user=interaction.options.getUser("user",true);
  const cases=await context.db.moderationCase.findMany({
    where:{guildId:runtime.guildDbId,targetId:user.id,action:"WARN"},orderBy:{createdAt:"desc"},take:15
  });
  const embed=new EmbedBuilder().setColor(0xf59e0b).setTitle("NEXORA • Warnings for "+user.username)
    .setDescription(cases.length?cases.map(row=>"**Case #"+row.caseNumber+"** · <t:"+Math.floor(row.createdAt.getTime()/1000)+":R>\nReason: "+(row.reason??"No reason recorded")+" · Staff: <@"+row.moderatorId+">").join("\n\n").slice(0,4000):"No warning cases found for this user.");
  await interaction.reply({embeds:[embed],ephemeral:true});
});
