import {describe,expect,it} from "vitest";
import {authorizeCommand,canUsePrivateComponent,isBotOwner,isGuildAdmin} from "../../apps/bot/src/services/authorization.js";
const ownerIds=new Set(["1131248987173814336"]);
describe("NEXORA authorization",()=>{
  it("recognizes the global owner by immutable Discord ID",()=>{
    expect(isBotOwner("1131248987173814336",ownerIds)).toBe(true);
    expect(isBotOwner("different-id",ownerIds)).toBe(false);
  });
  it("lets the global owner bypass every application-level command restriction",()=>{
    expect(authorizeCommand({userId:"1131248987173814336",guildId:null,ownerIds,access:"owner",permission:"security.configure"}))
      .toEqual({allowed:true,reason:"bot_owner"});
  });
  it("keeps configured administrators scoped to the guild role/user sets supplied",()=>{
    expect(isGuildAdmin("member-a",["role-x"],new Set(),new Set(["role-y"]))).toBe(false);
    expect(isGuildAdmin("member-a",["role-y"],new Set(),new Set(["role-y"]))).toBe(true);
  });
  it("requires an explicit granular permission grant for non-owner admins",()=>{
    const result=authorizeCommand({
      userId:"admin-a",guildId:"guild-a",guildOwnerId:"guild-owner",ownerIds,
      adminUserIds:new Set(["admin-a"]),permissionGrants:new Set(["moderation.warn"]),
      access:"guildAdmin",permission:"security.configure"
    });
    expect(result.allowed).toBe(false);
  });
  it("allows the Discord guild owner access to their guild's application controls",()=>{
    const result=authorizeCommand({userId:"owner-a",guildId:"guild-a",guildOwnerId:"owner-a",ownerIds,access:"guildAdmin",permission:"security.configure"});
    expect(result).toEqual({allowed:true,reason:"guild_owner"});
  });
  it("restricts private component sessions to their creator or global owner",()=>{
    expect(canUsePrivateComponent("member-a","member-a",ownerIds)).toBe(true);
    expect(canUsePrivateComponent("1131248987173814336","member-a",ownerIds)).toBe(true);
    expect(canUsePrivateComponent("member-b","member-a",ownerIds)).toBe(false);
  });
});
