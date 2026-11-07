import { test } from "node:test";
import assert from "node:assert/strict";
import { clockText, describeDuration, parseClock, splitSeconds, timeDuration, to12Hour, type DurationInput } from "./logic";

const run = (start: string, end: string, extra: Partial<DurationInput> = {}) => timeDuration({ start, end, overnight: "next", ...extra });

test("a working day: 09:00 to 17:30", () => {
  // 17:30 - 09:00 = 8 hours 30 minutes = 8.5 hours = 510 minutes = 30,600 seconds
  const r = run("09:00", "17:30");
  assert.equal(r.netSeconds, 30600);
  assert.deepEqual(r.net, { hours: 8, minutes: 30, seconds: 0 });
  assert.equal(r.decimalHours, 8.5);
  assert.equal(r.totalMinutes, 510);
  assert.equal(r.clock, "08:30:00");
  assert.equal(r.crossedMidnight, false);
  assert.equal(describeDuration(r.net), "8 hours 30 minutes");
});

test("overnight spans wrap past midnight", () => {
  // 22:00 to 06:00 is 2 hours until midnight plus 6 hours = 8 hours
  const r = run("22:00", "06:00");
  assert.equal(r.netSeconds, 28800);
  assert.equal(r.crossedMidnight, true);
  assert.match(r.steps[1], /next day/);
  assert.equal(run("23:30", "00:15").netSeconds, 45 * 60);
  assert.equal(run("00:00", "23:59").netSeconds, 86340); // 23 h 59 min
});

test("overnight can be switched off to catch typing mistakes", () => {
  assert.throws(() => run("22:00", "06:00", { overnight: "error" }), /earlier than the start time/);
  assert.equal(run("09:00", "10:00", { overnight: "error" }).netSeconds, 3600);
});

test("the same start and end is zero, plus any extra days", () => {
  assert.equal(run("12:00", "12:00").netSeconds, 0);
  assert.equal(describeDuration(run("12:00", "12:00").net), "0 minutes");
  assert.equal(run("12:00", "12:00", { extraDays: 1 }).netSeconds, 86400); // exactly 24 hours
  // 22:00 on Monday to 06:00 on Wednesday: 8 hours overnight + 1 extra day = 32 hours
  const r = run("22:00", "06:00", { extraDays: 1 });
  assert.equal(r.netSeconds, 32 * 3600);
  assert.equal(r.clock, "32:00:00");
  assert.deepEqual(r.net, { hours: 32, minutes: 0, seconds: 0 });
});

test("seconds are added to the start and end times", () => {
  // 09:00:15 to 09:01:45 is 90 seconds
  const r = run("09:00", "09:01", { startSeconds: 15, endSeconds: 45 });
  assert.equal(r.netSeconds, 90);
  assert.equal(describeDuration(r.net), "1 minute 30 seconds");
  assert.equal(r.totalMinutes, 1.5);
  assert.equal(run("09:00:30", "09:01:00").netSeconds, 30); // times that already carry seconds
  assert.throws(() => run("09:00", "10:00", { startSeconds: 60 }), /0 to 59/);
  assert.throws(() => run("09:00", "10:00", { endSeconds: 1.5 }), /0 to 59/);
});

test("an unpaid break is subtracted", () => {
  const r = run("09:00", "17:30", { breakMinutes: 30 });
  assert.equal(r.grossSeconds, 30600);
  assert.equal(r.breakSeconds, 1800);
  assert.equal(r.netSeconds, 28800);
  assert.equal(r.decimalHours, 8);
  assert.match(r.steps.join(" "), /Minus the break of 30 minutes: 08:00:00/);
  assert.throws(() => run("09:00", "09:30", { breakMinutes: 45 }), /break is longer/);
  assert.throws(() => run("09:00", "09:30", { breakMinutes: -5 }), /negative/);
});

test("decimal hours for payroll", () => {
  // 8 hours 25 minutes = 8 + 25/60 = 8.41666...
  const r = run("08:00", "16:25");
  assert.ok(Math.abs(r.decimalHours - 8.4166666667) < 1e-9);
  assert.equal(run("08:00", "09:15").decimalHours, 1.25);
});

test("times are validated", () => {
  assert.throws(() => run("25:00", "10:00"), /start time isn't a valid time/);
  assert.throws(() => run("09:00", "10:61"), /end time isn't a valid time/);
  assert.throws(() => run("", "10:00"), /Enter the start time/);
  assert.throws(() => run("9am", "10:00"), /Enter the start time/);
  assert.throws(() => run("09:00", "10:00", { extraDays: 1.5 }), /Extra days/);
  assert.equal(parseClock("9:05", "x"), 9 * 3600 + 5 * 60);
  assert.equal(parseClock("23:59:59", "x"), 86399);
});

test("formatting helpers", () => {
  assert.deepEqual(splitSeconds(3725), { hours: 1, minutes: 2, seconds: 5 });
  assert.equal(clockText(3725), "01:02:05");
  assert.equal(to12Hour(0), "12:00 AM");
  assert.equal(to12Hour(12 * 3600), "12:00 PM");
  assert.equal(to12Hour(13 * 3600 + 5 * 60), "1:05 PM");
  assert.equal(to12Hour(23 * 3600 + 59 * 60 + 30), "11:59:30 PM");
  assert.equal(describeDuration({ hours: 1, minutes: 0, seconds: 0 }), "1 hour");
  assert.equal(describeDuration({ hours: 0, minutes: 45, seconds: 10 }), "45 minutes 10 seconds");
});
