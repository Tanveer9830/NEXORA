import pino from "pino";
import { config } from "@nexora/config";
export const logger=pino({
  level:config.LOG_LEVEL,
  base:{application:"nexora",environment:config.NODE_ENV},
  redact:{paths:["DISCORD_TOKEN","DATABASE_URL","REDIS_URL","req.headers.authorization","*.token","*.password"],censor:"[REDACTED]"},
  timestamp:pino.stdTimeFunctions.isoTime
});
