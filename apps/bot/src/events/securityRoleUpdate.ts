import {Events,type Role} from "discord.js";
import type {BotContext} from "../types/context.js";
import {trackSecurityAction} from "../services/securityMonitor.js";
import {hasDangerousPermissionIncrease} from "../security/detection.js";
const event={
  name:Events.GuildRoleUpdate,
  async execute(before:Role,after:Role,context:BotContext) {
    if(hasDangerousPermissionIncrease(before.permissions.bitfield,after.permissions.bitfield)) {
      await trackSecurityAction(after.guild,context,"DANGEROUS_ROLE_UPDATE",after.id);
    }
  }
};
export default event;
