import {describe,expect,it} from "vitest";
import {calculateRiskScore,hasDangerousPermissionIncrease,thresholdExceeded} from "../../apps/bot/src/security/detection.js";

const ADMINISTRATOR=1n<<3n;
const MANAGE_WEBHOOKS=1n<<29n;
const SEND_MESSAGES=1n<<11n;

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
    expect(hasDangerousPermissionIncrease(0n,ADMINISTRATOR)).toBe(true);
    expect(hasDangerousPermissionIncrease(0n,MANAGE_WEBHOOKS)).toBe(true);
  });
  it("does not report removed or unrelated low-risk permissions as escalation",()=>{
    expect(hasDangerousPermissionIncrease(ADMINISTRATOR,0n)).toBe(false);
    expect(hasDangerousPermissionIncrease(0n,SEND_MESSAGES)).toBe(false);
  });
});
