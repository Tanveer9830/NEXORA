import {EmbedBuilder,PermissionFlagsBits,type ChatInputCommandInteraction,type GuildMember,type PermissionResolvable,type TextChannel} from "discord.js";
import {Prisma} from "@prisma/client";
import {canManageGuildPermission} from "./permissionService.js";
import {canBotModerateTarget,normalizeModerationReason} from "../security/moderationRules.js";
import type {BotContext} from "../types/context.js";

export interface ModerationRuntime {
  guild:NonNullable<ChatInputCommandInteraction["guild"]>;
  guildDbId:string;
  botMember:GuildMember;
  moderatorId:string;
}
export async function prepareModeration(
  interaction:ChatInputCommandInteraction,
  context:BotContext,
  requiredBotPermission?:PermissionResolvable
):Promise<ModerationRuntime|null> {
  if(!interaction.inCachedGuild()) {
    await interaction.reply({content:"Run this moderation command inside a server.",ephemeral:true});
    return null;
  }
  const access=await canManageGuildPermission(context.db,{
    userId:interaction.user.id,guildId:interaction.guildId,guildOwnerId:interaction.guild.ownerId,
    member:interaction.member,permission:"moderation.manage"
  });
  if(!access.allowed||!access.guildDbId) {
    await interaction.reply({content:"You need the server owner, Discord Manage Server, or a NEXORA admin grant for moderation.manage.",ephemeral:true});
    return null;
  }
  const botMember=await interaction.guild.members.fetchMe();
  if(requiredBotPermission&&!botMember.permissions.has(requiredBotPermission)) {
    await interaction.reply({content:"NEXORA is missing the required Discord permission: "+String(requiredBotPermission)+". The action was not performed.",ephemeral:true});
    return null;
  }
  return {guild:interaction.guild,guildDbId:access.guildDbId,botMember,moderatorId:interaction.user.id};
}

export async function fetchModerationTarget(
  interaction:ChatInputCommandInteraction,
  runtime:ModerationRuntime,
  userId:string
):Promise<GuildMember|null> {
  if(userId===runtime.guild.ownerId||userId===runtime.botMember.id) {
    await interaction.reply({content:"The server owner and NEXORA bot account are protected from this moderation action.",ephemeral:true});
    return null;
  }
  const target=await runtime.guild.members.fetch(userId).catch(()=>null);
  if(!target) {
    await interaction.reply({content:"That user is not currently a member of this server.",ephemeral:true});
    return null;
  }
  if(!canBotModerateTarget(runtime.botMember.roles.highest.position,target.roles.highest.position,target.id===runtime.guild.ownerId,target.id===runtime.botMember.id)) {
    await interaction.reply({content:"NEXORA's highest role must be above the target's highest role. No action was performed.",ephemeral:true});
    return null;
  }
  return target;
}

export async function recordModerationAction(
  context:BotContext,
  runtime:ModerationRuntime,
  input:{
    targetId:string;action:string;reason?:string;durationSeconds?:number|null;
    expiresAt?:Date|null;metadata?:Record<string,string|number|boolean|null>;
  }
):Promise<number|null> {
  const reason=normalizeModerationReason(input.reason);
  try {
    const record=await context.db.moderationCase.create({data:{
      guildId:runtime.guildDbId,targetId:input.targetId,moderatorId:runtime.moderatorId,
      action:input.action,reason,durationSeconds:input.durationSeconds??null,expiresAt:input.expiresAt??null,
      metadata:input.metadata?input.metadata as Prisma.InputJsonObject:undefined
    }});
    const settings=await context.db.guildSettings.findUnique({where:{guildId:runtime.guildDbId}});
    if(settings?.logChannelId) {
      try {
        const channel=await runtime.guild.channels.fetch(settings.logChannelId);
        if(channel?.isTextBased()) {
          const embed=new EmbedBuilder().setColor(0x7b2ff7).setTitle("NEXORA • Moderation Case #"+record.caseNumber)
            .addFields(
              {name:"Action",value:input.action,inline:true},
              {name:"Target",value:"<@"+input.targetId+"> ("+input.targetId+")",inline:true},
              {name:"Moderator",value:"<@"+runtime.moderatorId+">",inline:true},
              {name:"Reason",value:reason.slice(0,1000),inline:false}
            ).setTimestamp();
          await (channel as TextChannel).send({embeds:[embed],allowedMentions:{parse:[]}});
        }
      } catch(error) {
        context.logger.warn({err:error,channelId:settings.logChannelId},"Could not post moderation case to configured log channel");
      }
    }
    return record.caseNumber;
  } catch(error) {
    context.logger.error({err:error,action:input.action,targetId:input.targetId},"Moderation action succeeded but case persistence failed");
    return null;
  }
}

export function moderationSuccessMessage(action:string,targetId:string,caseNumber:number|null):string {
  return action+" applied to <@"+targetId+">."+(caseNumber===null?" WARNING: the database case record could not be saved.":" Case #"+caseNumber+".");
}
