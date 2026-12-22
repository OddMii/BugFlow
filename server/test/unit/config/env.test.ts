import { expect, test } from "vitest";
import { parseEnv } from "../../../src/config/env";

test("uses defaults when nothing is set", () => {
  expect(parseEnv({})).toEqual({
    PORT: 5000,
    CLIENT_URL: ["http://localhost:3000"],
    NODE_ENV: "development",
  });
});

test("treats empty values as not set", () => {
  const env = parseEnv({ PORT: "", MONGODB_URI: "", CLIENT_URL: "", NODE_ENV: "" });

  expect(env.PORT).toBe(5000);
  expect(env.MONGODB_URI).toBeUndefined();
});

test("reads the given values", () => {
  const env = parseEnv({
    PORT: "8080",
    MONGODB_URI: "mongodb+srv://cluster.example.net/bugflow",
    CLIENT_URL: "https://bugflow.example.com/",
    NODE_ENV: "production",
  });

  expect(env).toEqual({
    PORT: 8080,
    MONGODB_URI: "mongodb+srv://cluster.example.net/bugflow",
    CLIENT_URL: ["https://bugflow.example.com"],
    NODE_ENV: "production",
  });
});

test("reads several allowed origins from a comma-separated list", () => {
  const env = parseEnv({ CLIENT_URL: "http://localhost:3000, https://bugflow.example.com/app," });

  expect(env.CLIENT_URL).toEqual(["http://localhost:3000", "https://bugflow.example.com"]);
});

test.each([
  ["PORT", "abc"],
  ["PORT", "70000"],
  ["MONGODB_URI", "localhost:27017"],
  ["CLIENT_URL", "localhost:3000"],
  ["CLIENT_URL", "http://localhost:3000,localhost:4000"],
  ["NODE_ENV", "prod"],
])("rejects %s=%s and names the variable", (name, value) => {
  expect(() => parseEnv({ [name]: value })).toThrow(name);
});
