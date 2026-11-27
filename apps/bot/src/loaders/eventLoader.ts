import fg from "fast-glob";
import {pathToFileURL} from "node:url";
import type {Client} from "discord.js";
import type {BotContext} from "../types/context.js";
interface EventModule {name:string;once?:boolean;execute:(...args:any[])=>Promise<void>|void;}
export async function loadEvents(client:Client,context:BotContext,directory:string):Promise<void> {
  const files=await fg(["**/*.js","**/*.ts"],{cwd:directory,absolute:true,ignore:["**/*.d.ts","**/*.test.ts"]});
  for(const file of files.sort()) {
    const loaded=await import(pathToFileURL(file).href) as {default?:EventModule};
    const event=loaded.default;
    if(!event?.name||typeof event.execute!=="function") throw new Error(`Invalid event module: ${file}`);
    const handler=(...args:unknown[])=>{
      Promise.resolve(event.execute(...args,context)).catch((error:unknown)=>context.logger.error({err:error,event:event.name},"Event handler failed"));
    };
    if(event.once) client.once(event.name as never,handler as never);
    else client.on(event.name as never,handler as never);
  }
}
