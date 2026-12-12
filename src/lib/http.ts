import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function bodyOf<T = Record<string, unknown>>(request: Request): Promise<T> {
  try { return await request.json() as T; }
  catch { throw new Error("Request body must be valid JSON."); }
}

export function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}
