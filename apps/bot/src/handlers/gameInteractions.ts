import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder,type ButtonInteraction} from "discord.js";
import type {BotContext} from "../types/context.js";
import {isValidTriviaChoice} from "../security/gameRules.js";
interface TriviaSession {userId:string;guildId:string|null;correct:number;answer:string;why:string;}
export async function handleGameButton(interaction:ButtonInteraction,context:BotContext):Promise<boolean>{
 const parts=interaction.customId.split(":");
 if(parts[0]!=="nexora"||parts[1]!=="game")return false;
 if(parts[2]!=="trivia"||!parts[3]||parts[4]===undefined){
  await interaction.reply({content:"This game interaction is invalid or expired.",ephemeral:true});return true;
 }
 const key="nexora:trivia:"+parts[3];
 const raw=await context.redis.get(key);
 if(!raw){await interaction.reply({content:"This trivia question has expired. Start another with /trivia.",ephemeral:true});return true;}
 let session:TriviaSession;
 try{session=JSON.parse(raw) as TriviaSession;}catch{
  await context.redis.del(key);await interaction.reply({content:"This trivia session is invalid. Start another with /trivia.",ephemeral:true});return true;
 }
 if(interaction.user.id!==session.userId||interaction.guildId!==session.guildId){
  await interaction.reply({content:"This trivia question belongs to another player.",ephemeral:true});return true;
 }
 const choice=Number(parts[4]);
 if(!isValidTriviaChoice(choice,4)){await interaction.reply({content:"That trivia choice is invalid.",ephemeral:true});return true;}
 const claimed=await context.redis.getdel(key);
 if(!claimed){await interaction.reply({content:"This trivia question has already been answered.",ephemeral:true});return true;}
 const correct=choice===session.correct;
 const embed=new EmbedBuilder().setColor(correct?0x16a34a:0xef4444).setTitle(correct?"Correct answer!":"Not quite!")
  .setDescription("**Answer: "+session.answer+"**\n"+session.why)
  .setFooter({text:correct?"Nice work.":"Try another round with /trivia."});
 const row=new ActionRowBuilder<ButtonBuilder>();
 for(let index=0;index<4;index++)row.addComponents(
  new ButtonBuilder().setCustomId("nexora:game:answered:"+index).setLabel(index===session.correct?session.answer:"Option "+(index+1))
   .setStyle(index===session.correct?ButtonStyle.Success:ButtonStyle.Secondary).setDisabled(true)
 );
 await interaction.update({embeds:[embed],components:[row]});
 return true;
}
