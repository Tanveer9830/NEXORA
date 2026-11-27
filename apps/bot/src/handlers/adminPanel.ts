import {ActionRowBuilder,ButtonBuilder,ButtonStyle,EmbedBuilder} from "discord.js";
import type {PrismaClient} from "@prisma/client";

export async function buildAdminPanel(db:PrismaClient,discordGuildId:string,userId:string) {
  const guild=await db.guild.findUnique({where:{discordId:discordGuildId},include:{settings:true}});
  if(!guild) {
    const embed=new EmbedBuilder().setColor(0xef4444).setTitle("NEXORA • Admin Panel")
      .setDescription("No NEXORA administration configuration exists yet. Run /admin setup.");
    return {embeds:[embed],components:[]};
  }
  const [users,roles,permissions]=await Promise.all([
    db.guildAdminUser.findMany({where:{guildId:guild.id},orderBy:{createdAt:"asc"}}),
    db.guildAdminRole.findMany({where:{guildId:guild.id},orderBy:{createdAt:"asc"}}),
    db.guildAdminPermission.findMany({where:{guildId:guild.id},orderBy:{createdAt:"asc"}})
  ]);
  const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Server Admin Panel")
    .setDescription("Server: "+(guild.name??discordGuildId))
    .addFields(
      {name:"Admin users",value:users.length?users.map(row=>"<@"+row.userId+">").join("\n").slice(0,1000):"None",inline:true},
      {name:"Admin roles",value:roles.length?roles.map(row=>"<@&"+row.roleId+">").join("\n").slice(0,1000):"None",inline:true},
      {name:"Permission grants",value:String(permissions.length),inline:true}
    )
    .setFooter({text:"Use /admin commands to manage users, roles and permissions."});
  const row=new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder().setCustomId("nexora:admin:"+discordGuildId+":"+userId+":refresh").setLabel("Refresh").setStyle(ButtonStyle.Primary)
  );
  return {embeds:[embed],components:[row]};
}
