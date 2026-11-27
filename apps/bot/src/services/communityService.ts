import {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle} from "discord.js";
export function renderCommunityTemplate(template:string,member:{id:string;username:string;guildName:string;memberCount:number}):string {
 return template.replaceAll("{user}","<@"+member.id+">").replaceAll("{username}",member.username).replaceAll("{server}",member.guildName).replaceAll("{count}",String(member.memberCount)).slice(0,1900);
}
export function suggestionEmbed(input:{content:string;authorId:string;upvotes:number;downvotes:number;status:string}) {
 return new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Community Suggestion").setDescription(input.content.slice(0,3500))
  .addFields({name:"Submitted by",value:"<@"+input.authorId+">",inline:true},{name:"Status",value:input.status,inline:true},{name:"Votes",value:"👍 "+input.upvotes+"   👎 "+input.downvotes,inline:true}).setTimestamp();
}
export function suggestionButtons(id:string) {
 return new ActionRowBuilder<ButtonBuilder>().addComponents(
  new ButtonBuilder().setCustomId("nexora:community:suggestion:"+id+":1").setLabel("Upvote").setEmoji("👍").setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId("nexora:community:suggestion:"+id+":-1").setLabel("Downvote").setEmoji("👎").setStyle(ButtonStyle.Secondary)
 );
}
export function pollEmbed(input:{question:string;options:string[];counts:number[];status:string}) {
 const total=input.counts.reduce((sum,count)=>sum+count,0);
 const fields=input.options.map((option,index)=>({name:(index+1)+". "+option,value:String(input.counts[index]??0)+" votes"+(total?" · "+Math.round(((input.counts[index]??0)/total)*100)+"%":""),inline:false}));
 return new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • "+(input.status==="OPEN"?"Community Poll":"Poll Results")).setDescription(input.question.slice(0,1000)).addFields(fields).setFooter({text:"Total votes: "+total+" · "+input.status});
}
export function pollButtons(id:string,options:string[],disabled=false) {
 const row=new ActionRowBuilder<ButtonBuilder>();
 for(let index=0;index<options.length;index++)row.addComponents(new ButtonBuilder().setCustomId("nexora:community:poll:"+id+":"+index).setLabel(options[index]!.slice(0,80)).setStyle(ButtonStyle.Primary).setDisabled(disabled));
 return row;
}
