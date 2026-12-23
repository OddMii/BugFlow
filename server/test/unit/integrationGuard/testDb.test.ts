import { describe, expect, test } from "vitest";
import { assertTestDatabase, getDbName } from "../../integration/testDb";

describe("test database guard", () => {
  test("accepts a database whose name ends with _test", () => {
    expect(() => assertTestDatabase("bugflow_test")).not.toThrow();
  });

  test.each(["bugflow", "bugflow_test_backup", "test", ""])("refuses %j", (name) => {
    expect(() => assertTestDatabase(name)).toThrow(/not a test database/);
  });

  test("refuses when there is no connection", () => {
    expect(() => assertTestDatabase()).toThrow(/no database/);
  });

  test("reads the database name from a MongoDB address", () => {
    expect(getDbName("mongodb://127.0.0.1:27017/bugflow_test")).toBe("bugflow_test");
    expect(getDbName("mongodb://127.0.0.1:27017/bugflow")).toBe("bugflow");
  });
});
