import { test } from "node:test";
import assert from "node:assert/strict";
import { getErrorMessage } from "../src/utils/errorMessage.js";

test("shows actionable server errors", () => {
  assert.equal(
    getErrorMessage({ response: { data: { message: "Invalid email" } } }),
    "Invalid email",
  );
});

test("explains network failures and hides generic internal errors", () => {
  assert.match(getErrorMessage({ isAxiosError: true }), /reach the server/);
  assert.equal(
    getErrorMessage(
      { response: { data: { message: "Internal server error" } } },
      "Unable to save",
    ),
    "Unable to save",
  );
});
