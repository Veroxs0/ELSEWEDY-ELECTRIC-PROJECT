import test from "node:test";
import assert from "node:assert/strict";
import {
  formatCurrencyAmount,
  getProjectFilterCounts,
  getProjectStatistics,
  getProjectWorkspaceStatistics,
} from "../src/services/projectData.js";

test("project filters and statistics use the same status groups", () => {
  const projects = [
    { statusGroup: "In Progress" },
    { statusGroup: "Under Review" },
    { statusGroup: "Under Review" },
    { statusGroup: "Completed" },
  ];
  assert.equal(getProjectFilterCounts(projects)["Under Review"], 2);
  assert.deepEqual(getProjectStatistics(projects), {
    total: 4, inProgress: 1, underReview: 2, onHold: 0, completed: 1,
  });
});

test("workspace counts missing and issue requirements", () => {
  const result = getProjectWorkspaceStatistics({
    requirements: [{ status: "Met" }, { status: "Missing" }, { status: "Issue" }],
    bomItems: 3,
  });
  assert.equal(result.openIssues, 2);
  assert.equal(result.bomItems, 3);
});

test("currency formatting handles compact values", () => {
  assert.equal(formatCurrencyAmount(2_000_000, "USD"), "USD 2M");
  assert.equal(formatCurrencyAmount(25_000), "EGP 25K");
});
