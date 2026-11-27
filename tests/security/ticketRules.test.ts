import {describe,expect,it} from "vitest";
import {canAccessTicket,canClaimTicket,canReopenTicket} from "../../apps/bot/src/security/ticketRules.js";
describe("NEXORA ticket authorization and state rules",()=>{
  it("allows ticket owner or manager but not other members",()=>{
    expect(canAccessTicket("owner-a","owner-a",false)).toBe(true);
    expect(canAccessTicket("owner-a","staff-a",true)).toBe(true);
    expect(canAccessTicket("owner-a","other-a",false)).toBe(false);
  });
  it("allows only unclaimed non-closed tickets to be claimed",()=>{
    expect(canClaimTicket("OPEN",null)).toBe(true);
    expect(canClaimTicket("CLAIMED","staff-a")).toBe(false);
    expect(canClaimTicket("CLOSED",null)).toBe(false);
  });
  it("allows only closed tickets to reopen",()=>{
    expect(canReopenTicket("CLOSED")).toBe(true);
    expect(canReopenTicket("OPEN")).toBe(false);
    expect(canReopenTicket("CLAIMED")).toBe(false);
  });
});
