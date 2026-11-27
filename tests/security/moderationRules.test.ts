import {describe,expect,it} from "vitest";
import {canBotModerateTarget,isValidTimeoutSeconds,MAX_TIMEOUT_SECONDS,normalizeModerationReason} from "../../apps/bot/src/security/moderationRules.js";
describe("NEXORA moderation policy",()=>{
  it("blocks guild owners and the bot itself",()=>{
    expect(canBotModerateTarget(10,1,true,false)).toBe(false);
    expect(canBotModerateTarget(10,1,false,true)).toBe(false);
  });
  it("requires the bot's highest role to be above the target",()=>{
    expect(canBotModerateTarget(10,9,false,false)).toBe(true);
    expect(canBotModerateTarget(9,10,false,false)).toBe(false);
    expect(canBotModerateTarget(10,10,false,false)).toBe(false);
  });
  it("accepts only timeout durations from one minute to 28 days",()=>{
    expect(isValidTimeoutSeconds(60)).toBe(true);
    expect(isValidTimeoutSeconds(MAX_TIMEOUT_SECONDS)).toBe(true);
    expect(isValidTimeoutSeconds(59)).toBe(false);
    expect(isValidTimeoutSeconds(MAX_TIMEOUT_SECONDS+1)).toBe(false);
    expect(isValidTimeoutSeconds(60.5)).toBe(false);
  });
  it("normalizes empty reasons and caps very long reasons",()=>{
    expect(normalizeModerationReason("   ")).toBe("No reason provided.");
    expect(normalizeModerationReason("a".repeat(600))).toHaveLength(500);
  });
});
