export interface ApiResponse<T> {
  status: number;
  data: T;
}

export interface ApiErrorResponse {
  status: number;
  data: null;
  message: string;
  detail?: string;
}
