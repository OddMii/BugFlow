// An error that carries the HTTP status the client should get.
export class HttpError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    name = "HttpError",
  ) {
    super(message);
    this.name = name;
  }
}
