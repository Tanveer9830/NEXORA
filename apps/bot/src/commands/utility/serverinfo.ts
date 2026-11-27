import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const data=new SlashCommandBuilder().setName("serverinfo").setDescription("Show public information about this Discord server.");
const command:Command={data,description:"Show public information about the current server.",access:"public",async execute(interaction){
 if(!interaction.guild){await interaction.reply({content:"This command is available inside a server.",ephemeral:true});return;}
 const guild=interaction.guild;
 const owner=await guild.fetchOwner().catch(()=>null);
 const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Server Information")
  .setThumbnail(guild.iconURL({size:256})??null)
  .addFields(
   {name:"Server",value:guild.name,inline:true},
   {name:"Owner",value:owner?"<@"+owner.id+">":"Unavailable",inline:true},
   {name:"Members",value:String(guild.memberCount),inline:true},
   {name:"Created",value:"<t:"+Math.floor(guild.createdTimestamp/1000)+":D>",inline:true},
   {name:"Channels",value:String(guild.channels.cache.size),inline:true},
   {name:"Roles",value:String(guild.roles.cache.size),inline:true},
   {name:"Verification",value:guild.verificationLevel.toString(),inline:true},
   {name:"Boost level",value:String(guild.premiumTier),inline:true},
   {name:"Boosts",value:String(guild.premiumSubscriptionCount??0),inline:true}
  ).setFooter({text:"Server-specific information"}).setTimestamp();
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
