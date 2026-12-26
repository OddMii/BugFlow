import { expect, test, vi } from "vitest";
import { retry } from "../../../src/shared/retry";

test("gives the first answer without repeating the work", async () => {
  const work = vi.fn().mockResolvedValue("ok");

  expect(await retry(work, [1, 1])).toBe("ok");
  expect(work).toHaveBeenCalledOnce();
});

test("repeats the work until it succeeds", async () => {
  const work = vi.fn().mockRejectedValueOnce(new Error("first")).mockResolvedValue("ok");

  expect(await retry(work, [1, 1])).toBe("ok");
  expect(work).toHaveBeenCalledTimes(2);
});

test("throws the last error when every try fails", async () => {
  const work = vi.fn().mockRejectedValueOnce(new Error("first")).mockRejectedValueOnce(new Error("second")).mockRejectedValue(new Error("last"));

  await expect(retry(work, [1, 1])).rejects.toThrow("last");
  expect(work).toHaveBeenCalledTimes(3);
});
