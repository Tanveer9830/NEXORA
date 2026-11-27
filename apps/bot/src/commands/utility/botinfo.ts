import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
import {formatDuration} from "../../utils/formatDuration.js";
const data=new SlashCommandBuilder().setName("botinfo").setDescription("Show NEXORA bot and runtime information.");
const command:Command={data,description:"Show NEXORA bot and runtime information.",access:"public",async execute(interaction,context){
 const client=context.client;
 const guilds=client.guilds.cache.size;
 const users=client.guilds.cache.reduce((sum,guild)=>sum+(guild.memberCount??0),0);
 const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Bot Information")
  .setThumbnail(client.user?.displayAvatarURL()??null)
  .setDescription("**One Bot. Infinite Possibilities.**")
  .addFields(
   {name:"Bot",value:client.user?.tag??"Connecting",inline:true},
   {name:"Discord.js",value:"v14",inline:true},
   {name:"Gateway latency",value:client.ws.ping+" ms",inline:true},
   {name:"Servers",value:String(guilds),inline:true},
   {name:"Approx. members",value:String(users),inline:true},
   {name:"Uptime",value:formatDuration(process.uptime()),inline:true},
   {name:"Commands",value:String(context.commands.size),inline:true},
   {name:"Runtime",value:process.version,inline:true},
   {name:"Memory",value:Math.round(process.memoryUsage().rss/1024/1024)+" MB RSS",inline:true}
  ).setFooter({text:"Free Discord-only bot"}).setTimestamp();
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
