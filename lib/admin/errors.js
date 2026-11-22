// Server-side "known" error: message user ko dikhaya ja sakta hai (baaqi errors generic dikhte hain).
export class AdminDataError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "AdminDataError";
    this.code = code;
  }
}
