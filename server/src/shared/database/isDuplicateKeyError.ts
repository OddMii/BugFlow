// MongoDB refuses a value that a unique index already holds with code 11000.
export const isDuplicateKeyError = (error: unknown) => error instanceof Error && "code" in error && error.code === 11000;
