import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder} from "discord.js";
import type {BotContext} from "../types/context.js";

export function buildOwnerPanel(context:BotContext,userId:string,page:"overview"|"servers"|"audit"="overview") {
  const guilds=context.client.guilds.cache;
  const memory=process.memoryUsage();
  const formatMb=(bytes:number)=>(bytes/1024/1024).toFixed(1)+" MB";
  let embed:EmbedBuilder;
  if(page==="servers") {
    const items=[...guilds.values()].sort((a,b)=>a.name.localeCompare(b.name)).slice(0,15);
    embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Connected Servers")
      .setDescription(items.length?items.map((guild,index)=>(index+1)+". **"+guild.name+"** · "+guild.id).join("\n"):"No servers are currently cached.")
      .setFooter({text:"Showing up to 15 cached guilds."});
  } else if(page==="audit") {
    embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Audit")
      .setDescription("Use /owner audit to view the latest persisted owner and administration actions.");
  } else {
    embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Global Control Center")
      .setDescription("Private owner workspace. Select a view below.")
      .addFields(
        {name:"Connected guilds",value:String(guilds.size),inline:true},
        {name:"Loaded commands",value:String(context.commands.size),inline:true},
        {name:"Process uptime",value:(process.uptime()/3600).toFixed(2)+" hours",inline:true},
        {name:"Memory",value:formatMb(memory.rss),inline:true},
        {name:"Runtime",value:process.version,inline:true},
        {name:"Maintenance",value:context.redis.status==="ready"?"Redis online":"Redis unavailable",inline:true}
      ).setFooter({text:"One Bot. Infinite Possibilities."});
  }
  const row=new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("nexora:owner:"+userId+":overview").setLabel("Overview").setStyle(page==="overview"?ButtonStyle.Primary:ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("nexora:owner:"+userId+":servers").setLabel("Servers").setStyle(page==="servers"?ButtonStyle.Primary:ButtonStyle.Secondary),
    new ButtonBuilder().setCustomId("nexora:owner:"+userId+":audit").setLabel("Audit").setStyle(page==="audit"?ButtonStyle.Primary:ButtonStyle.Secondary)
  );
  return {embeds:[embed],components:[row]};
}
