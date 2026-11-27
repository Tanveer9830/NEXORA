import {randomUUID} from "node:crypto";
import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
const bank=[
 {q:"Which planet is known as the Red Planet?",a:["Venus","Mars","Jupiter","Mercury"],correct:1,why:"Mars looks reddish because of iron minerals in its soil."},
 {q:"What is the largest ocean on Earth?",a:["Atlantic","Indian","Arctic","Pacific"],correct:3,why:"The Pacific Ocean is the largest and deepest ocean."},
 {q:"Which gas do plants absorb from the atmosphere?",a:["Oxygen","Carbon dioxide","Nitrogen","Helium"],correct:1,why:"Plants use carbon dioxide during photosynthesis."},
 {q:"How many sides does a hexagon have?",a:["Five","Six","Seven","Eight"],correct:1,why:"A hexagon has six sides."},
 {q:"Which instrument measures temperature?",a:["Barometer","Thermometer","Anemometer","Compass"],correct:1,why:"A thermometer is used to measure temperature."},
 {q:"What is the chemical symbol for gold?",a:["Ag","Go","Au","Gd"],correct:2,why:"Gold's chemical symbol is Au, from the Latin aurum."},
 {q:"Which continent contains the Sahara Desert?",a:["Asia","Africa","Australia","South America"],correct:1,why:"The Sahara is in northern Africa."},
 {q:"What is the fastest land animal?",a:["Lion","Horse","Cheetah","Leopard"],correct:2,why:"The cheetah is the fastest land animal."}
];
const data=new SlashCommandBuilder().setName("trivia").setDescription("Answer a quick general-knowledge trivia question.");
const command:Command={data,description:"Play an interactive no-stakes trivia question.",access:"public",async execute(interaction,context){
 const question=bank[Math.floor(Math.random()*bank.length)]!;
 const sessionId=randomUUID();
 const session={userId:interaction.user.id,guildId:interaction.guildId,correct:question.correct,answer:question.a[question.correct]!,why:question.why};
 await context.redis.set("nexora:trivia:"+sessionId,JSON.stringify(session),"EX",90);
 const buttons=new ActionRowBuilder<ButtonBuilder>();
 question.a.forEach((answer,index)=>buttons.addComponents(
  new ButtonBuilder().setCustomId("nexora:game:trivia:"+sessionId+":"+index).setLabel(answer).setStyle(ButtonStyle.Primary)
 ));
 const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Trivia Challenge")
  .setDescription("**"+question.q+"**").setFooter({text:"You have 90 seconds · One answer · Just for fun"});
 await interaction.reply({embeds:[embed],components:[buttons],ephemeral:true});
}};
export default command;
