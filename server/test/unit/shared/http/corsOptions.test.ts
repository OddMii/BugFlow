import { expect, test } from "vitest";
import { createCorsOptions } from "../../../../src/shared/http/corsOptions";

const isAllowed = (allowed: string[], origin: string | undefined) => {
  const { origin: check } = createCorsOptions(allowed);
  if (typeof check !== "function") throw new Error("expected an origin function");
  let result: unknown;
  check(origin, (_error, value) => {
    result = value;
  });
  return result;
};

test("allows only origins in the list, matched exactly", () => {
  const allowed = ["http://localhost:3000", "https://bugflow.example.com"];

  expect(isAllowed(allowed, "https://bugflow.example.com")).toBe(true);
  expect(isAllowed(allowed, "http://localhost:3000")).toBe(true);
  expect(isAllowed(allowed, "https://bugflow.example.com.evil.test")).toBe(false);
  expect(isAllowed(allowed, "http://localhost:3001")).toBe(false);
});

test("lets requests without an Origin header through", () => {
  expect(isAllowed(["http://localhost:3000"], undefined)).toBe(true);
});
