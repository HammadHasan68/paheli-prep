import { NextResponse } from 'next/server';

export interface ApiError {
  code: string;
  message: string;
}

export interface ApiResponse<T = unknown> {
  ok: boolean;
  data: T | null;
  error: ApiError | null;
}

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json<ApiResponse<T>>(
    { ok: true, data, error: null },
    { status }
  );
}

export function apiError(
  code: string,
  message: string,
  status = 400,
  headers?: HeadersInit
) {
  return NextResponse.json<ApiResponse<null>>(
    { ok: false, data: null, error: { code, message } },
    { status, headers }
  );
}
