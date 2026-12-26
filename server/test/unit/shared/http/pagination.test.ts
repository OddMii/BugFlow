import { expect, test } from "vitest";
import { toPaginatedResponse } from "../../../../src/shared/http/pagination";

test.each([
  ["the first of several pages", 1, 10, 25, 3, true],
  ["the last page", 3, 10, 25, 3, false],
  ["a last page that is exactly full", 2, 10, 20, 2, false],
  ["the page before a full last page", 1, 10, 20, 2, true],
  ["a page after the last", 9, 10, 25, 3, false],
  ["an empty list", 1, 10, 0, 0, false],
])("%s", (_name, page, limit, total, totalPages, hasNextPage) => {
  expect(toPaginatedResponse(["a"], page, limit, total)).toEqual({
    data: ["a"],
    pagination: { page, limit, total, totalPages, hasNextPage },
  });
});
