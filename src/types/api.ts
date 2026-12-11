/* @info - Mirrors the backend's envelope (backend/src/helpers/response). Every
   route answers one of these two shapes. */
export interface ApiSuccess<T> {
  timestamp: string;
  status: number;
  success: true;
  data: T;
}

export interface ApiFailure {
  timestamp: string;
  status: number;
  success: false;
  /** `{ message }`, or `{ "<field>": "<message>" }` for a validation error */
  error: { message?: string; [field: string]: unknown };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
