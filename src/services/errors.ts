export type ServiceErrorCode =
  | "not-found"
  | "forbidden"
  | "locked"
  | "invalid"
  | "expired"
  | "unauthorized"
  | "conflict"
  | "rate-limited"
  | "server";

/* @info - Typed failures let screens branch on the state (404 / 403 / locked)
   instead of string-matching a message. */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode;

  constructor(code: ServiceErrorCode, message: string) {
    super(message);
    this.name = "ServiceError";
    this.code = code;
  }
}
