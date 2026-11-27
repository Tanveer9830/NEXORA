import {REST,Routes} from "discord.js";
import {fileURLToPath} from "node:url";
import {dirname,join} from "node:path";
import {config} from "@nexora/config";
import {loadCommands} from "./loaders/commandLoader.js";
const root=dirname(fileURLToPath(import.meta.url));
const commands=await loadCommands(join(root,"commands"));
const rest=new REST({version:"10"}).setToken(config.DISCORD_TOKEN);
const body=[...commands.values()].map(command=>command.data.toJSON());
if(config.DEV_GUILD_ID) {
  await rest.put(Routes.applicationGuildCommands(config.CLIENT_ID,config.DEV_GUILD_ID),{body});
  console.log(`Registered ${body.length} command(s) in development guild.`);
} else {
  await rest.put(Routes.applicationCommands(config.CLIENT_ID),{body});
  console.log(`Registered ${body.length} global command(s).`);
}
