import {describe,expect,it} from "vitest";
import {formatDuration} from "../../apps/bot/src/utils/formatDuration.js";
describe("NEXORA duration formatter",()=>{
 it("formats seconds and compound durations",()=>{
  expect(formatDuration(59)).toBe("59s");
  expect(formatDuration(61)).toBe("1m 1s");
  expect(formatDuration(3661)).toBe("1h 1m 1s");
  expect(formatDuration(90061)).toBe("1d 1h 1m 1s");
 });
 it("does not display negative elapsed time",()=>expect(formatDuration(-100)).toBe("0s"));
});
