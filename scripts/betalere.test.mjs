import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { payerFor } from "../js/logic.js";

const adults = [{ id: "mor" }, { id: "far" }];
const data = readFileSync(new URL("../supabase/test/fixtures/betalere.csv", import.meta.url), "utf8");
for (const row of data.trim().split(/\r?\n/).slice(1)) {
  const [name, payerMode, ids, week, payerOverride, expected] = row.split(",");
  test("ukens betaler · " + name, () => {
    const plan = { payerMode, payerIds: ids ? ids.split("|") : null };
    assert.equal(payerFor({ index: Number(week), payerOverride }, plan, adults), expected);
  });
}
