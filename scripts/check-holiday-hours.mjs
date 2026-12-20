import assert from "node:assert/strict";
import test from "node:test";
import { amsterdamDate, christmasWeek, getLocationStatus, isClosedDate, scheduledCounters } from "../src/lib/openingHours.ts";

const shop = { winkel: "09:00–18:00" };
const nextShop = { isOpen: false, soort: "dagVanaf", tijd: "09:00", dag: 2 };
const nextFriday = { isOpen: false, soort: "dagVanaf", tijd: "08:30", dag: 5 };

test("Kerstmelding verschijnt en verdwijnt op Nederlandse middernacht", () => {
  assert.equal(christmasWeek(new Date("2026-12-19T22:59:59Z")), false);
  assert.equal(christmasWeek(new Date("2026-12-19T23:00:00Z")), true);
  assert.equal(christmasWeek(new Date("2026-12-26T22:59:59Z")), true);
  assert.equal(christmasWeek(new Date("2026-12-26T23:00:00Z")), false);
  assert.equal(christmasWeek(new Date("2027-12-25T10:00:00Z")), false);
});

function expectPlanner(instant, date, today, hours) {
  assert.deepEqual(scheduledCounters(new Date(instant)), {
    date: new Date(date + "T12:00:00Z"), today, ids: Object.keys(hours), hours,
  }, instant);
}

test("Kerstsluiting volgt de Amsterdamse kalender, alleen in 2026", () => {
  for (const [instant, iso, closed] of [
    ["2026-12-24T22:59:59Z", "2026-12-24", false],
    ["2026-12-24T23:00:00Z", "2026-12-25", true],
    ["2026-12-25T23:00:00Z", "2026-12-26", true],
    ["2026-12-26T22:59:59Z", "2026-12-26", true],
    ["2026-12-26T23:00:00Z", "2026-12-27", false],
    ["2027-12-25T10:00:00Z", "2027-12-25", false],
  ]) {
    assert.equal(amsterdamDate(new Date(instant)), iso);
    assert.equal(isClosedDate(iso), closed);
  }
});

test("24 december blijft normaal, na sluitingstijd volgt dinsdag 29 december", () => {
  const before = "2026-12-24T17:59:59+01:00";
  const after = "2026-12-24T18:00:00+01:00";
  expectPlanner(before, "2026-12-24", true, shop);
  assert.deepEqual(getLocationStatus("winkel", new Date(before)), { isOpen: true, soort: "openTot", tijd: "18:00" });
  expectPlanner(after, "2026-12-29", false, shop);
  assert.deepEqual(getLocationStatus("winkel", new Date(after)), nextShop);
  assert.deepEqual(getLocationStatus("voorschoten", new Date(before)), nextFriday);
});

test("Beide kerstdagen zijn alle locaties dicht en geen markt wordt als vandaag of morgen aangekondigd", () => {
  for (const day of ["2026-12-25", "2026-12-26"]) {
    for (const time of ["00:00", "08:30", "09:00", "11:00", "16:59", "23:59"]) {
      const instant = day + "T" + time + ":00+01:00";
      const now = new Date(instant);
      assert.deepEqual(getLocationStatus("winkel", now), nextShop);
      assert.deepEqual(getLocationStatus("markt", now), { isOpen: false, soort: "dagVanaf", tijd: "08:30", dag: 3 });
      assert.deepEqual(getLocationStatus("voorschoten", now), nextFriday);
      expectPlanner(instant, "2026-12-29", false, shop);
    }
  }
});

test("Wekelijkse kramen hervatten hun normale rooster, ook na meer dan zeven dagen", () => {
  assert.deepEqual(getLocationStatus("voorschoten", new Date("2026-12-18T17:30:00+01:00")), nextFriday);
  expectPlanner("2026-12-29T11:00:00+01:00", "2026-12-29", true, shop);
  expectPlanner("2026-12-30T11:00:00+01:00", "2026-12-30", true, { ...shop, "markt-woensdag": "08:30–17:00" });
  expectPlanner("2026-12-31T18:00:00+01:00", "2027-01-01", false, { ...shop, voorschoten: "08:30–17:30" });
  expectPlanner("2027-01-02T11:00:00+01:00", "2027-01-02", true, { winkel: "09:00–17:00", markt: "08:30–17:00" });
});

test("De planner volgt de lokale dag bij beide zomertijdwissels", () => {
  expectPlanner("2026-03-28T23:05:00Z", "2026-03-31", false, shop);
  expectPlanner("2026-10-24T22:05:00Z", "2026-10-27", false, shop);
  assert.equal(getLocationStatus("winkel", new Date("2026-03-31T07:00:00Z")).isOpen, true);
  assert.equal(getLocationStatus("winkel", new Date("2026-10-27T07:00:00Z")).isOpen, false);
});
