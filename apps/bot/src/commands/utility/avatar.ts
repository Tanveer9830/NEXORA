import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const data=new SlashCommandBuilder().setName("avatar").setDescription("Show a user's Discord avatar.")
 .addUserOption(o=>o.setName("user").setDescription("User whose avatar to show.").setRequired(false));
const command:Command={data,description:"Display a Discord avatar.",access:"public",async execute(interaction){
 const user=interaction.options.getUser("user")??interaction.user;
 const url=user.displayAvatarURL({size:1024,extension:"png"});
 const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle(user.username+"'s Avatar")
  .setImage(url).setURL(url);
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
