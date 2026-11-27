import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import {randomInt} from "node:crypto";
import type {Command} from "../../types/command.js";
import {resolveRps,type RpsChoice} from "../../security/gameRules.js";
const choices:RpsChoice[]=["rock","paper","scissors"];
const data=new SlashCommandBuilder().setName("rps").setDescription("Play a quick round of rock, paper, scissors.")
 .addStringOption(o=>o.setName("choice").setDescription("Choose your move.").setRequired(true)
  .addChoices({name:"Rock",value:"rock"},{name:"Paper",value:"paper"},{name:"Scissors",value:"scissors"}));
const command:Command={data,description:"Play a no-stakes round of rock, paper, scissors.",access:"public",async execute(interaction){
 const player=interaction.options.getString("choice",true) as RpsChoice;
 const bot=choices[randomInt(choices.length)]!;
 const result=resolveRps(player,bot);
 const label=result==="win"?"You win this round!":result==="lose"?"NEXORA wins this round.":"It's a draw.";
 const embed=new EmbedBuilder().setColor(result==="win"?0x16a34a:result==="lose"?0xef4444:0x00c8e8)
  .setTitle("NEXORA • Rock Paper Scissors")
  .addFields({name:"Your choice",value:player.toUpperCase(),inline:true},{name:"NEXORA",value:bot.toUpperCase(),inline:true})
  .setDescription("**"+label+"**").setFooter({text:"Just for fun · No coins, wagers or real rewards"});
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
