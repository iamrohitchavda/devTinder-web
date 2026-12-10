import { test } from "node:test";
import assert from "node:assert/strict";
import { formatCallDuration } from "../src/utils/callDuration.js";

test("formats call durations including minutes and hours", () => {
  assert.equal(formatCallDuration(0), "0:00");
  assert.equal(formatCallDuration(65), "1:05");
  assert.equal(formatCallDuration(3605), "1:00:05");
  assert.equal(formatCallDuration(-1), "0:00");
});
