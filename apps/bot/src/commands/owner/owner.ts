import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import type {Command} from "../../types/command.js";
import {buildOwnerPanel} from "../../handlers/ownerPanel.js";
import {config} from "@nexora/config";

const data=new SlashCommandBuilder().setName("owner").setDescription("Global NEXORA owner controls.")
  .addSubcommand(s=>s.setName("panel").setDescription("Open the private global control center."))
  .addSubcommand(s=>s.setName("stats").setDescription("View global bot and process statistics."))
  .addSubcommand(s=>s.setName("servers").setDescription("List connected Discord servers."))
  .addSubcommand(s=>s.setName("audit").setDescription("View recent persisted audit events."))
  .addSubcommand(s=>s.setName("maintenance").setDescription("Enable or disable read-only maintenance mode.")
    .addBooleanOption(o=>o.setName("enabled").setDescription("Whether maintenance mode should be enabled.").setRequired(true)));

const command:Command={
  data,description:"Global owner panel, statistics, server list, audit and maintenance controls.",access:"owner",
  async execute(interaction,context) {
    if(!config.ownerIds.has(interaction.user.id)) {
      await interaction.reply({content:"This command is restricted to NEXORA bot owners.",ephemeral:true});return;
    }
    const action=interaction.options.getSubcommand();
    if(action==="panel") {
      await interaction.reply({...buildOwnerPanel(context,interaction.user.id),ephemeral:true});return;
    }
    if(action==="stats") {
      const memory=process.memoryUsage();
      const maintenance=(await context.redis.get("nexora:maintenance"))==="true";
      const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Global Statistics")
        .addFields(
          {name:"Guilds",value:String(context.client.guilds.cache.size),inline:true},
          {name:"Commands",value:String(context.commands.size),inline:true},
          {name:"Uptime",value:(process.uptime()/3600).toFixed(2)+" hours",inline:true},
          {name:"RSS",value:(memory.rss/1024/1024).toFixed(1)+" MB",inline:true},
          {name:"Heap used",value:(memory.heapUsed/1024/1024).toFixed(1)+" MB",inline:true},
          {name:"Maintenance",value:maintenance?"Enabled":"Disabled",inline:true},
          {name:"Node.js",value:process.version,inline:true}
        ).setTimestamp();
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(action==="servers") {
      const items=[...context.client.guilds.cache.values()].sort((a,b)=>a.name.localeCompare(b.name)).slice(0,20);
      const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Connected Servers")
        .setDescription(items.length?items.map((guild,index)=>(index+1)+". **"+guild.name+"** · "+guild.id).join("\n"):"No connected servers.")
        .setFooter({text:"Showing up to 20 cached servers."});
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(action==="audit") {
      const records=await context.db.ownerAuditLog.findMany({orderBy:{createdAt:"desc"},take:12});
      const embed=new EmbedBuilder().setColor(0x00c8e8).setTitle("NEXORA • Recent Audit Events")
        .setDescription(records.length?records.map(row=>"• <t:"+Math.floor(row.createdAt.getTime()/1000)+":R> **"+row.action+"** by <@"+row.actorId+">"+(row.guildId?" · guild "+row.guildId:"")).join("\n").slice(0,4000):"No audit entries have been recorded yet.");
      await interaction.reply({embeds:[embed],ephemeral:true});return;
    }
    if(action==="maintenance") {
      const enabled=interaction.options.getBoolean("enabled",true);
      await context.redis.set("nexora:maintenance",enabled?"true":"false");
      await interaction.reply({content:"Maintenance mode is now **"+(enabled?"enabled":"disabled")+"**. Non-owner commands will be paused while enabled.",ephemeral:true});
      return;
    }
  }
};
export default command;
