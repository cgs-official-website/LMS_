const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getCapacityTier, getStudentTier } = require("../utils/subscriptionCapacity");

test("student count tiers include the defined boundary values", () => {
  assert.equal(getStudentTier(199).key, "BASIC");
  assert.equal(getStudentTier(200).key, "STANDARD");
  assert.equal(getStudentTier(499).key, "STANDARD");
  assert.equal(getStudentTier(500).key, "PROFESSIONAL");
  assert.equal(getStudentTier(1499).key, "PROFESSIONAL");
  assert.equal(getStudentTier(1500).key, "PREMIUM");
});

test("plan capacity tiers remain finite and reject invalid capacities", () => {
  assert.equal(getCapacityTier(199).key, "BASIC");
  assert.equal(getCapacityTier(200).key, "STANDARD");
  assert.equal(getCapacityTier(500).key, "PROFESSIONAL");
  assert.equal(getCapacityTier(1500).key, "PREMIUM");
  assert.equal(getCapacityTier(0), null);
  assert.equal(getCapacityTier(Infinity), null);
});
