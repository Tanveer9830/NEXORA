import fg from "fast-glob";
import { pathToFileURL } from "node:url";
import { Collection } from "discord.js";
import type { Command } from "../types/command.js";
export async function loadCommands(directory:string):Promise<Collection<string,Command>> {
  const commands=new Collection<string,Command>();
  const files=await fg(["**/*.js","**/*.ts"],{cwd:directory,absolute:true,ignore:["**/*.d.ts","**/*.test.ts"]});
  for(const file of files.sort()) {
    const loaded=await import(pathToFileURL(file).href) as {default?:Command};
    const command=loaded.default;
    if(!command?.data?.name||typeof command.execute!=="function") throw new Error(`Invalid command module: ${file}`);
    if(commands.has(command.data.name)) throw new Error(`Duplicate slash command name: ${command.data.name}`);
    commands.set(command.data.name,command);
  }
  return commands;
}
