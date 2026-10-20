import test from "node:test";
import assert from "node:assert/strict";
import { csvCell } from "../src/csvUtils.js";

test("CSV cells neutralize spreadsheet formula injection", () => {
  for (const value of ["=1+1", "+SUM(A1:A2)", "-2+3", "@SUM(A1)", "  =cmd", "\t+cmd"]) {
    assert.equal(csvCell(value).startsWith('"\''), true, `${JSON.stringify(value)} should be neutralized`);
  }
  assert.equal(csvCell("ordinary text"), '"ordinary text"');
  assert.equal(csvCell('text "quoted"'), '"text ""quoted"""');
});
