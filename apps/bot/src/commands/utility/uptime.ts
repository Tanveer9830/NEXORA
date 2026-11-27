import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
import {formatDuration} from "../../utils/formatDuration.js";
const data=new SlashCommandBuilder().setName("uptime").setDescription("Show how long this NEXORA process has been running.");
const command:Command={data,description:"Show the current bot process uptime.",access:"public",async execute(interaction){
 const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Uptime")
  .setDescription("NEXORA has been running for **"+formatDuration(process.uptime())+"**.")
  .setFooter({text:"Process uptime resets after a restart."});
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
