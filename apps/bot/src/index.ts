import {Client,GatewayIntentBits} from "discord.js";
import {Redis} from "ioredis";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import {config} from "@nexora/config";
import {prisma} from "@nexora/database";
import {logger} from "./utils/logger.js";
import {loadCommands} from "./loaders/commandLoader.js";
import {loadEvents} from "./loaders/eventLoader.js";
import type {BotContext} from "./types/context.js";
const root=dirname(fileURLToPath(import.meta.url));
const intents=[
 GatewayIntentBits.Guilds,GatewayIntentBits.GuildModeration,GatewayIntentBits.GuildWebhooks,
 ...(config.ENABLE_GUILD_MEMBERS?[GatewayIntentBits.GuildMembers]:[]),
 ...(config.ENABLE_MESSAGE_XP||config.ENABLE_MESSAGE_CONTENT?[GatewayIntentBits.GuildMessages]:[]),
 ...(config.ENABLE_MESSAGE_CONTENT?[GatewayIntentBits.MessageContent]:[])
];
const client=new Client({intents});
const redis=new Redis(config.REDIS_URL,{lazyConnect:true,maxRetriesPerRequest:2,enableReadyCheck:true});
let shuttingDown=false;
async function shutdown(signal:string):Promise<void>{
 if(shuttingDown)return;shuttingDown=true;logger.info({signal},"NEXORA shutting down");client.destroy();
 try{if(redis.status!=="end")await redis.quit();}catch(error){logger.warn({err:error},"Redis shutdown reported an error");}
 await prisma.$disconnect();
}
async function bootstrap():Promise<void>{
 await prisma.$connect();await redis.connect();await redis.ping();
 const commands=await loadCommands(join(root,"commands"));
 const context:BotContext={client,commands,db:prisma,redis,logger};
 await loadEvents(client,context,join(root,"events"));
 logger.info({commandCount:commands.size,ownerCount:config.ownerIds.size,
  intents:["Guilds","GuildModeration","GuildWebhooks",...(config.ENABLE_GUILD_MEMBERS?["GuildMembers"]:[]),
   ...(config.ENABLE_MESSAGE_XP||config.ENABLE_MESSAGE_CONTENT?["GuildMessages"]:[]),...(config.ENABLE_MESSAGE_CONTENT?["MessageContent"]:[])]},"Starting NEXORA");
 await client.login(config.DISCORD_TOKEN);
}
process.once("SIGINT",()=>{void shutdown("SIGINT").finally(()=>process.exit(0));});
process.once("SIGTERM",()=>{void shutdown("SIGTERM").finally(()=>process.exit(0));});
process.on("unhandledRejection",reason=>logger.error({err:reason},"Unhandled promise rejection"));
process.on("uncaughtException",error=>{logger.fatal({err:error},"Uncaught exception");void shutdown("uncaughtException").finally(()=>process.exit(1));});
bootstrap().catch(async error=>{logger.fatal({err:error},"NEXORA startup failed");await shutdown("startup-failure");process.exitCode=1;});
