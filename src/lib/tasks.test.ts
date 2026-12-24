import { describe, expect, it } from "vitest";
import {
  formatDateOnlyLong,
  formatDueDate,
  parseDateOnly,
  toDateOnly,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
} from "@/lib/tasks";

describe("task display helpers", () => {
  it("formats date-only due dates in UTC", () => {
    expect(formatDueDate("2026-12-28")).toBe("Dec 28");
    expect(formatDueDate(null)).toBeNull();
  });

  it("round-trips date-only values without timezone drift", () => {
    const date = parseDateOnly("2026-12-28");
    expect(date).toBeDefined();
    expect(toDateOnly(date as Date)).toBe("2026-12-28");
    expect(formatDateOnlyLong("2026-12-28")).toBe("Dec 28, 2026");
    expect(parseDateOnly("2026-02-31")).toBeUndefined();
    expect(parseDateOnly(null)).toBeUndefined();
  });

  it("has labels for every workflow status and priority", () => {
    expect(Object.keys(TASK_STATUS_LABELS)).toEqual([
      "BACKLOG",
      "TODO",
      "IN_PROGRESS",
      "IN_REVIEW",
      "DONE",
    ]);
    expect(Object.keys(TASK_PRIORITY_LABELS)).toEqual(["LOW", "MEDIUM", "HIGH", "URGENT"]);
  });
});
