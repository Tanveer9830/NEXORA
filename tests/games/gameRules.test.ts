import {describe,expect,it} from "vitest";
import {isValidTriviaChoice,resolveRps} from "../../apps/bot/src/security/gameRules.js";
describe("NEXORA casual game rules",()=>{
 it("resolves rock-paper-scissors outcomes",()=>{
  expect(resolveRps("rock","scissors")).toBe("win");
  expect(resolveRps("paper","scissors")).toBe("lose");
  expect(resolveRps("rock","rock")).toBe("draw");
 });
 it("accepts only valid integer trivia choices",()=>{
  expect(isValidTriviaChoice(0,4)).toBe(true);
  expect(isValidTriviaChoice(3,4)).toBe(true);
  expect(isValidTriviaChoice(-1,4)).toBe(false);
  expect(isValidTriviaChoice(4,4)).toBe(false);
  expect(isValidTriviaChoice(1.2,4)).toBe(false);
 });
});
