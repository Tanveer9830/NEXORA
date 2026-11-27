import {AuditLogEvent,EmbedBuilder,type Guild,type TextChannel} from "discord.js";
import {config} from "@nexora/config";
import type {BotContext} from "../types/context.js";
import {calculateRiskScore,thresholdExceeded} from "../security/detection.js";

export type SecurityAction="CHANNEL_DELETE"|"ROLE_DELETE"|"MEMBER_BAN"|"DANGEROUS_ROLE_UPDATE"|"WEBHOOK_ACTIVITY";
interface SecurityRule {auditType?:AuditLogEvent;thresholdKey:string;defaultThreshold:number;baseRisk:number;label:string;}
const rules:Record<SecurityAction,SecurityRule>={
  CHANNEL_DELETE:{auditType:AuditLogEvent.ChannelDelete,thresholdKey:"channelDelete",defaultThreshold:3,baseRisk:25,label:"Channel deletion"},
  ROLE_DELETE:{auditType:AuditLogEvent.RoleDelete,thresholdKey:"roleDelete",defaultThreshold:2,baseRisk:35,label:"Role deletion"},
  MEMBER_BAN:{auditType:AuditLogEvent.MemberBanAdd,thresholdKey:"memberBan",defaultThreshold:5,baseRisk:15,label:"Member ban"},
  DANGEROUS_ROLE_UPDATE:{auditType:AuditLogEvent.RoleUpdate,thresholdKey:"dangerousRoleUpdate",defaultThreshold:2,baseRisk:30,label:"Dangerous role permission change"},
  WEBHOOK_ACTIVITY:{thresholdKey:"webhookActivity",defaultThreshold:3,baseRisk:10,label:"Webhook configuration activity"}
};
function delay(ms:number):Promise<void>{return new Promise(resolve=>setTimeout(resolve,ms));}

async function findAuditActor(guild:Guild,auditType:AuditLogEvent|undefined,targetId:string|undefined,context:BotContext) {
  if(!auditType)return {actorId:null as string|null,auditEntryId:null as string|null};
  await delay(1200);
  try {
    const logs=await guild.fetchAuditLogs({type:auditType,limit:10});
    const entry=[...logs.entries.values()].find(candidate=>{
      const target=(candidate.target as {id?:string}|null)?.id;
      return Date.now()-candidate.createdTimestamp<20_000&&(!targetId||target===targetId);
    });
    return {actorId:entry?.executorId??entry?.executor?.id??null,auditEntryId:entry?.id??null};
  } catch(error) {
    context.logger.warn({err:error,guildId:guild.id,auditType},"Could not read Discord audit log; event remains unattributed");
    return {actorId:null as string|null,auditEntryId:null as string|null};
  }
}

export async function trackSecurityAction(guild:Guild,context:BotContext,action:SecurityAction,targetId?:string):Promise<void> {
  const guildRecord=await context.db.guild.upsert({
    where:{discordId:guild.id},create:{discordId:guild.id,name:guild.name},update:{name:guild.name}
  });
  const settings=await context.db.securitySettings.findUnique({where:{guildId:guildRecord.id}});
  if(!settings?.enabled)return;

  const rule=rules[action];
  const attribution=await findAuditActor(guild,rule.auditType,targetId,context);
  const actorId=attribution.actorId;
  let trusted=actorId===guild.ownerId||(actorId?config.ownerIds.has(actorId):false);
  if(actorId&&!trusted) {
    trusted=Boolean(await context.db.trustedUser.findUnique({
      where:{guildId_userId:{guildId:guildRecord.id,userId:actorId}}
    }));
  }

  const thresholdConfig=typeof settings.thresholds==="object"&&settings.thresholds!==null&&!Array.isArray(settings.thresholds)
    ?settings.thresholds as Record<string,unknown>:{};
  const configuredThreshold=Number(thresholdConfig[rule.thresholdKey]??rule.defaultThreshold);
  const threshold=Number.isInteger(configuredThreshold)?Math.max(1,Math.min(50,configuredThreshold)):rule.defaultThreshold;
  const windowSeconds=Math.max(5,Math.min(60,settings.windowSeconds));
  let count=1;
  if(actorId) {
    const key="nexora:security:"+guildRecord.id+":"+actorId+":"+action;
    count=await context.redis.incr(key);
    if(count===1)await context.redis.expire(key,windowSeconds);
  }

  const riskScore=trusted?0:calculateRiskScore(rule.baseRisk,count);
  const triggered=Boolean(actorId)&&thresholdExceeded(count,threshold,trusted);
  let incidentId:string|undefined;
  if(triggered) {
    const incidentKey=actorId+":"+action+":"+Math.floor(Date.now()/60_000);
    const incident=await context.db.securityIncident.upsert({
      where:{guildId_incidentKey:{guildId:guildRecord.id,incidentKey}},
      create:{guildId:guildRecord.id,incidentKey,eventType:action,actorId,riskScore,eventCount:1,summary:rule.label+" exceeded the configured threshold."},
      update:{eventCount:{increment:1},riskScore,summary:rule.label+" exceeded the configured threshold."}
    });
    incidentId=incident.id;
  }
  await context.db.securityEvent.create({data:{
    guildId:guildRecord.id,incidentId,eventType:action,actorId,targetId,trusted,riskScore,
    auditEntryId:attribution.auditEntryId,
    details:{threshold,windowSeconds,actorAttributed:Boolean(actorId),source:"discord_gateway"}
  }});

  if(triggered&&count===threshold&&settings.responseMode==="ALERT"&&settings.alertChannelId) {
    try {
      const channel=await guild.channels.fetch(settings.alertChannelId);
      if(channel?.isTextBased()) {
        const embed=new EmbedBuilder().setColor(0xef4444).setTitle("NEXORA • Security Incident")
          .setDescription(rule.label+" activity crossed the configured threshold.")
          .addFields(
            {name:"Actor",value:actorId?"<@"+actorId+"> ("+actorId+")":"Unknown",inline:false},
            {name:"Actions",value:String(count)+" / "+String(threshold),inline:true},
            {name:"Window",value:String(windowSeconds)+" seconds",inline:true},
            {name:"Risk score",value:String(riskScore)+"/100",inline:true},
            {name:"Target",value:targetId??"Not available",inline:false}
          ).setFooter({text:"Alert only: NEXORA has not automatically punished or removed anyone."}).setTimestamp();
        await (channel as TextChannel).send({embeds:[embed],allowedMentions:{parse:[]}});
      }
    } catch(error) {
      context.logger.warn({err:error,guildId:guild.id,channelId:settings.alertChannelId},"Could not send configured security alert");
    }
  }
}
