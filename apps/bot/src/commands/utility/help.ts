import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const command:Command={
  data:new SlashCommandBuilder().setName("help").setDescription("Show the NEXORA commands currently available."),
  description:"List implemented NEXORA commands.",
  access:"public",
  async execute(interaction,context) {
    const lines=[...context.commands.values()].sort((a,b)=>a.data.name.localeCompare(b.data.name))
      .map(command=>`**/${command.data.name}** — ${command.description}`);
    const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Command Guide")
      .setDescription(lines.join("\n")||"No commands registered.")
      .setFooter({text:"One Bot. Infinite Possibilities."});
    await interaction.reply({embeds:[embed],ephemeral:true});
  }
};
export default command;
