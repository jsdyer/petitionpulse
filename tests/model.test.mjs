import test from "node:test";
import assert from "node:assert/strict";
import * as M from "../web/model.mjs";
test("arbitrary public IDs, same-day deadline and declining tally", () => {
  assert.equal(M.number("9001"), "e-9001");
  assert.equal(M.number("e-x"), "");
  assert.equal(
    M.stage({ deadline: "2031-10-01" }, "2031-10-01"),
    "Closing today",
  );
  assert.equal(
    M.delta({
      history: [
        [1, 40],
        [2, 32],
      ],
    }),
    -8,
  );
  assert.equal(M.delta({ history: [[1, 40]] }), null);
});

test("regional subtotals do not replace the House figure or assign the difference", () => {
  const r = {total:42, regions:{Ontario:31,Manitoba:10}};
  assert.deepEqual(M.regionalTotals(r), {subtotal:41,difference:1});
  assert.equal(M.regionalTotals({...r,total:40}).difference, -1);
  assert.equal(M.regionalTotals({...r,total:41}).difference, 0);
  assert.equal(M.regionalTotals({...r,regions:{}}).subtotal, 0);
  assert.equal(r.total,42);
});

test("regional order keeps ties stable and unlisted regions below zero", () => {
  const a = {regions:{Quebec:0}}, b = {regions:{}};
  const c = {regions:{Quebec:12}}, d = {regions:{Quebec:12}};
  assert.equal(M.regionalCount(b, "Quebec"), null);
  assert.equal(M.regionalCount(a, "Quebec"), 0);
  assert.deepEqual([a,b,c,d].sort(M.byRegion("Quebec")), [c,d,a,b]);
});
