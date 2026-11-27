import "dotenv/config";
import {z} from "zod";
const snowflake=/^\d{17,20}$/;
const booleanString=z.enum(["true","false"]).default("false").transform(value=>value==="true");
const schema=z.object({
 DISCORD_TOKEN:z.string().min(1,"DISCORD_TOKEN is required"),
 CLIENT_ID:z.string().regex(snowflake,"CLIENT_ID must be a Discord snowflake"),
 DEV_GUILD_ID:z.string().regex(snowflake).optional().or(z.literal("")),
 OWNER_IDS:z.string().default("1131248987173814336"),
 DATABASE_URL:z.string().min(1),REDIS_URL:z.string().min(1),
 ENABLE_MESSAGE_CONTENT:booleanString,ENABLE_GUILD_MEMBERS:booleanString,ENABLE_MESSAGE_XP:booleanString,
 AI_ENABLED:booleanString,
 AI_BASE_URL:z.string().url().default("http://localhost:11434/v1"),
 AI_MODEL:z.string().min(1).default("llama3.1"),
 AI_API_KEY:z.string().optional().default(""),
 AI_TIMEOUT_MS:z.coerce.number().int().min(5000).max(60000).default(25000),
 NODE_ENV:z.enum(["development","production","test"]).default("development"),
 LOG_LEVEL:z.enum(["fatal","error","warn","info","debug","trace","silent"]).default("info")
});
const parsed=schema.parse(process.env);
const ownerIds=parsed.OWNER_IDS.split(",").map(value=>value.trim()).filter(Boolean);
if(ownerIds.length===0||ownerIds.some(id=>!snowflake.test(id)))throw new Error("OWNER_IDS must contain valid comma-separated Discord user IDs.");
export const config=Object.freeze({...parsed,DEV_GUILD_ID:parsed.DEV_GUILD_ID||undefined,ownerIds:new Set(ownerIds)});
export type AppConfig=typeof config;
