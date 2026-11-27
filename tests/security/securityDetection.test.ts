import {describe,expect,it} from "vitest";
import {PermissionFlagsBits} from "discord.js";
import {calculateRiskScore,hasDangerousPermissionIncrease,thresholdExceeded} from "../../apps/bot/src/security/detection.js";

describe("NEXORA defensive security detection",()=>{
  it("only triggers an incident at or above the configured burst threshold",()=>{
    expect(thresholdExceeded(2,3,false)).toBe(false);
    expect(thresholdExceeded(3,3,false)).toBe(true);
  });
  it("suppresses threshold incidents for trusted actors",()=>{
    expect(thresholdExceeded(99,2,true)).toBe(false);
  });
  it("scores repeated activity with a safe 0–100 bound",()=>{
    expect(calculateRiskScore(25,1)).toBe(25);
    expect(calculateRiskScore(25,4)).toBe(55);
    expect(calculateRiskScore(90,9)).toBe(100);
  });
  it("detects additions of administrator or sensitive management permissions",()=>{
    expect(hasDangerousPermissionIncrease(0n,PermissionFlagsBits.Administrator)).toBe(true);
    expect(hasDangerousPermissionIncrease(0n,PermissionFlagsBits.ManageWebhooks)).toBe(true);
  });
  it("does not report removed or unrelated low-risk permissions as escalation",()=>{
    expect(hasDangerousPermissionIncrease(PermissionFlagsBits.Administrator,0n)).toBe(false);
    expect(hasDangerousPermissionIncrease(0n,PermissionFlagsBits.SendMessages)).toBe(false);
  });
});
