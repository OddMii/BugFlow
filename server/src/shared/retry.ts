const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Runs the work again after each delay; the last error is thrown. Only for work that is safe to repeat.
export const retry = async <T>(work: () => Promise<T>, delaysMs: readonly number[]): Promise<T> => {
  for (const delay of delaysMs) {
    try {
      return await work();
    } catch {
      await wait(delay);
    }
  }
  return work();
};
