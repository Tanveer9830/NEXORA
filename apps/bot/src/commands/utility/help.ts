import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const data=new SlashCommandBuilder().setName("help").setDescription("Show NEXORA commands that are currently registered.");
const command:Command={data,description:"Show the current NEXORA command index.",access:"public",async execute(interaction,context){
 const commands=[...context.commands.values()].sort((a,b)=>a.data.name.localeCompare(b.data.name));
 const lines=commands.map(item=>{
  const description=item.description||"No description available.";
  return "`/"+item.data.name+"` — "+description;
 });
 const sections:string[]=[];
 for(let i=0;i<lines.length;i+=12)sections.push(lines.slice(i,i+12).join("\n"));
 const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Command Directory")
  .setDescription("**One Bot. Infinite Possibilities.**\nOnly currently registered commands are listed below.")
  .addFields(sections.slice(0,5).map((value,index)=>({name:"Commands "+(index*12+1)+"–"+Math.min((index+1)*12,lines.length),value,inline:false})))
  .setFooter({text:commands.length+" registered commands · More modules will be added"});
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
