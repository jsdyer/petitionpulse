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
