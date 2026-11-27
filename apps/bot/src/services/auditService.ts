import type { PrismaClient } from "@prisma/client";
import type { Logger } from "pino";
export async function recordOwnerAction(db:PrismaClient,logger:Logger,input:{
  actorId:string;action:string;guildId?:string|null;targetId?:string|null;metadata?:Record<string,unknown>
}):Promise<void> {
  try {
    const guild=input.guildId?await db.guild.upsert({
      where:{discordId:input.guildId},create:{discordId:input.guildId},update:{}
    }):null;
    await db.ownerAuditLog.create({data:{
      actorId:input.actorId,action:input.action,guildId:guild?.id??null,targetId:input.targetId??null,
      metadata:input.metadata?JSON.parse(JSON.stringify(input.metadata)):undefined
    }});
  } catch(error) {
    logger.error({err:error,action:input.action},"Failed to persist owner audit event");
    throw error;
  }
}
