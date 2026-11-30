import { test } from "node:test";
import assert from "node:assert/strict";
import { eventPhase, groupEventsBySchedule, listUpcomingEvents } from "../src/lib/event-schedule.ts";
import { parseSchoolDate, toDateInput, toDateTimeInput } from "../src/lib/school-time.ts";
import { classNumber, classRangeWarning, highestListedClass } from "../src/lib/admission-classes.ts";
import { csvCell } from "../src/lib/csv.ts";
import { readPublication } from "../src/lib/visibility.ts";

const ist = (value) => new Date(`${value}+05:30`);

test("events: single-day classification uses Asia/Kolkata calendar days", () => {
  const now = ist("2026-11-30T23:30:00"); // 18:00 UTC: still 30 November in India
  assert.equal(eventPhase({ eventDate: ist("2026-11-30T00:00:00"), status: "UPCOMING" }, now), "today");
  assert.equal(eventPhase({ eventDate: ist("2026-12-01T00:00:00"), status: "UPCOMING" }, now), "upcoming");
  assert.equal(eventPhase({ eventDate: ist("2026-11-29T00:00:00"), status: "UPCOMING" }, now), "past");
});

test("events: a multi-day event is ongoing until its end date passes, never upcoming afterwards", () => {
  const event = { eventDate: ist("2026-11-29T00:00:00"), endDate: ist("2026-12-01T00:00:00"), status: "UPCOMING" };
  assert.equal(eventPhase(event, ist("2026-11-28T10:00:00")), "upcoming");
  assert.equal(eventPhase(event, ist("2026-11-30T10:00:00")), "today");
  assert.equal(eventPhase(event, ist("2026-12-01T23:00:00")), "today");
  assert.equal(eventPhase(event, ist("2026-12-02T00:30:00")), "past");
});

test("events: a stale manual UPCOMING flag cannot keep a past dated event upcoming", () => {
  const groups = groupEventsBySchedule([{ eventDate: ist("2025-01-01T00:00:00"), status: "UPCOMING" }], ist("2026-11-30T10:00:00"));
  assert.equal(groups.past.length, 1);
  assert.equal(listUpcomingEvents(groups).length, 0);
});

test("dates from admin forms are read as IST, not server time", () => {
  assert.equal(parseSchoolDate("2026-12-25T09:00")?.toISOString(), "2026-12-25T03:30:00.000Z");
  assert.equal(parseSchoolDate("2026-12-25")?.toISOString(), "2026-12-24T18:30:00.000Z");
  assert.equal(parseSchoolDate("2026-12-25", { endOfDay: true })?.toISOString(), "2026-12-25T18:29:59.000Z");
  assert.equal(parseSchoolDate("not a date"), null);
  assert.equal(parseSchoolDate(""), null);
  const stored = parseSchoolDate("2026-12-25T09:00");
  assert.equal(toDateTimeInput(stored), "2026-12-25T09:00");
  assert.equal(toDateInput(stored), "2026-12-25");
});

test("admissions: class range in text is compared with the class list", () => {
  assert.equal(classNumber("Class-12"), 12);
  assert.equal(classNumber("Class IX"), 9);
  assert.equal(classNumber("KG-2"), null);
  assert.equal(highestListedClass(["Playgroup", "KG-1", "Class-1", "Class-12"]), 12);
  assert.match(classRangeWarning("Admissions Open – Playgroup to Class IX", "", ["Playgroup", "Class-1", "Class-12"]) ?? "", /Class 9.*Class 12/);
  assert.equal(classRangeWarning("Admissions Open – Playgroup to Class XII", "", ["Playgroup", "Class-12"]), null);
  assert.equal(classRangeWarning("Admissions open", "", ["Class-12"]), null);
});

test("CSV export neutralises spreadsheet formulas and quotes values", () => {
  assert.equal(csvCell("=HYPERLINK(\"x\")"), "\"'=HYPERLINK(\"\"x\"\")\"");
  assert.equal(csvCell("+919876543210"), "\"'+919876543210\"");
  assert.equal(csvCell("Plain, text"), "\"Plain, text\"");
  assert.equal(csvCell(null), "\"\"");
});

test("unknown publication values fall back to Draft", () => {
  assert.equal(readPublication("PUBLISHED"), "PUBLISHED");
  assert.equal(readPublication("SCHEDULED"), "SCHEDULED");
  assert.equal(readPublication("anything"), "DRAFT");
  assert.equal(readPublication(null), "DRAFT");
});
