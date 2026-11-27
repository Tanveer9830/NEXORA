import type {ButtonInteraction} from "discord.js";
import type {BotContext} from "../types/context.js";
import {pollButtons,pollEmbed,suggestionButtons,suggestionEmbed} from "../services/communityService.js";
function asStrings(value:unknown):string[]{return Array.isArray(value)?value.filter((item):item is string=>typeof item==="string"):[];}
export async function handleCommunityButton(interaction:ButtonInteraction,context:BotContext):Promise<boolean>{
 const parts=interaction.customId.split(":");
 if(parts[0]!=="nexora"||parts[1]!=="community")return false;
 if(!interaction.inCachedGuild()){await interaction.reply({content:"Community voting is available only in a server.",ephemeral:true});return true;}
 const kind=parts[2],id=parts[3],value=parts[4];
 if(!kind||!id||!value){await interaction.reply({content:"This voting control is invalid or expired.",ephemeral:true});return true;}
 const guild=await context.db.guild.findUnique({where:{discordId:interaction.guildId}});
 if(!guild){await interaction.reply({content:"The server's community configuration is unavailable.",ephemeral:true});return true;}
 if(kind==="suggestion"){
  const vote=Number(value);
  if(vote!==1&&vote!==-1){await interaction.reply({content:"Invalid suggestion vote.",ephemeral:true});return true;}
  const suggestion=await context.db.communitySuggestion.findFirst({where:{id,guildId:guild.id}});
  if(!suggestion||suggestion.status!=="PENDING"){await interaction.reply({content:"This suggestion is no longer open for voting.",ephemeral:true});return true;}
  await context.db.suggestionVote.upsert({where:{suggestionId_userId:{suggestionId:id,userId:interaction.user.id}},create:{suggestionId:id,userId:interaction.user.id,value:vote},update:{value:vote,createdAt:new Date()}});
  const votes=await context.db.suggestionVote.findMany({where:{suggestionId:id},select:{value:true}});
  const upvotes=votes.filter(x=>x.value===1).length,downvotes=votes.filter(x=>x.value===-1).length;
  await context.db.communitySuggestion.update({where:{id},data:{upvotes,downvotes}});
  await interaction.message.edit({embeds:[suggestionEmbed({content:suggestion.content,authorId:suggestion.authorId,upvotes,downvotes,status:suggestion.status})],components:[suggestionButtons(id)]});
  await interaction.reply({content:"Your vote was saved. You can change it by choosing the other option.",ephemeral:true});return true;
 }
 if(kind==="poll"){
  const optionIndex=Number(value);
  const poll=await context.db.communityPoll.findFirst({where:{id,guildId:guild.id}});
  if(!poll||poll.status!=="OPEN"||(poll.endsAt&&poll.endsAt.getTime()<=Date.now())){await interaction.reply({content:"This poll is closed.",ephemeral:true});return true;}
  const options=asStrings(poll.options);
  if(!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=options.length){await interaction.reply({content:"That poll option is invalid.",ephemeral:true});return true;}
  await context.db.pollVote.upsert({where:{pollId_userId:{pollId:id,userId:interaction.user.id}},create:{pollId:id,userId:interaction.user.id,optionIndex},update:{optionIndex,createdAt:new Date()}});
  const votes=await context.db.pollVote.findMany({where:{pollId:id},select:{optionIndex:true}});
  const counts=options.map((_,i)=>votes.filter(x=>x.optionIndex===i).length);
  await interaction.message.edit({embeds:[pollEmbed({question:poll.question,options,counts,status:poll.status})],components:[pollButtons(id,options)]});
  await interaction.reply({content:"Your vote was recorded. You can change your choice while the poll is open.",ephemeral:true});return true;
 }
 await interaction.reply({content:"This community interaction is not supported.",ephemeral:true});return true;
}
