import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const data=new SlashCommandBuilder().setName("userinfo").setDescription("Show public information about a server member.")
 .addUserOption(o=>o.setName("user").setDescription("Member to inspect; defaults to yourself.").setRequired(false));
const command:Command={data,description:"Show public user and server-membership information.",access:"public",async execute(interaction){
 if(!interaction.inCachedGuild()){await interaction.reply({content:"Run this command inside a server.",ephemeral:true});return;}
 const user=interaction.options.getUser("user")??interaction.user;
 const member=await interaction.guild.members.fetch(user.id).catch(()=>null);
 const roles=member?[...member.roles.cache.values()].filter(role=>role.id!==interaction.guild.id).sort((a,b)=>b.position-a.position).slice(0,12):[];
 const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • User Information")
  .setThumbnail(user.displayAvatarURL({size:256}))
  .addFields(
   {name:"User",value:user.tag,inline:true},
   {name:"User ID",value:user.id,inline:true},
   {name:"Account created",value:"<t:"+Math.floor(user.createdTimestamp/1000)+":D>",inline:true},
   {name:"Joined server",value:member?.joinedTimestamp?"<t:"+Math.floor(member.joinedTimestamp/1000)+":R>":"Not available",inline:true},
   {name:"Bot account",value:user.bot?"Yes":"No",inline:true},
   {name:"Roles",value:roles.length?roles.map(role=>role.toString()).join(" ").slice(0,1000):"No visible roles",inline:false}
  );
 await interaction.reply({embeds:[embed],ephemeral:true});
}};
export default command;
