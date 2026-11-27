import {EmbedBuilder,SlashCommandBuilder} from "discord.js";
import {Prisma} from "@prisma/client";
import type {Command} from "../../types/command.js";
const command:Command={
  data:new SlashCommandBuilder().setName("ping").setDescription("Check NEXORA gateway and service health."),
  description:"Check gateway, PostgreSQL and Redis status.",
  access:"public",
  async execute(interaction,context) {
    await interaction.deferReply({ephemeral:true});
    const [database,redis]=await Promise.all([
      context.db.$queryRaw(Prisma.raw("SELECT 1")).then(()=>"online").catch(()=>"offline"),
      context.redis.ping().then(()=>"online").catch(()=>"offline")
    ]);
    const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • System Status")
      .addFields(
        {name:"Gateway",value:`${context.client.ws.ping} ms`,inline:true},
        {name:"Database",value:database,inline:true},
        {name:"Redis",value:redis,inline:true}
      ).setTimestamp();
    await interaction.editReply({embeds:[embed]});
  }
};
export default command;
