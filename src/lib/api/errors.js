import { safeErrorMessage } from "./userFacingErrors.js";

/**
 * Normalized error shape shared by mock and real API adapters.
 */
export class ApiError extends Error {
  constructor({ status = 500, code = "UNKNOWN_ERROR", message, fieldErrors = {}, requestId = "local" }) {
    super(safeErrorMessage(message));
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

export function normalizeApiError(error) {
  if (error instanceof ApiError) return error;
  if (error?.name === "TimeoutError") {
    return new ApiError({ status: 504, code: "REQUEST_TIMEOUT", message: "Phản hồi quá chậm. Hãy kiểm tra kết nối và dữ liệu trước khi thử lại." });
  }
  if (error?.name === "AbortError") return error;
  return new ApiError({
    status: error?.status || 500,
    code: error?.code || "NETWORK_ERROR",
    message: safeErrorMessage(error?.message),
  });
}
