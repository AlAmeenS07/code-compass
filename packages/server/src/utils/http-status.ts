export enum HttpStatus {
  Ok = 200,
  Accepted = 202,
  NoContent = 204,
  BadRequest = 400,
  NotFound = 404,
  Conflict = 409,
  TooManyRequests = 429,
  InternalServerError = 500,
  ServiceUnavailable = 503,
  GatewayTimeout = 504,
}
