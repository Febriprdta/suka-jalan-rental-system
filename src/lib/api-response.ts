import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { HttpError } from "./rbac";

export function apiError(err: unknown) {
  if (err instanceof HttpError) {
    return NextResponse.json(
      { error: err.message, code: err.code ?? "ERROR" },
      { status: err.status }
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    return NextResponse.json(
      {
        error: firstIssue?.message ?? "Data yang dikirim tidak valid.",
        code: "VALIDATION_ERROR",
        details: err.issues.map((i) => ({
          path: i.path.join("."),
          message: i.message,
        })),
      },
      { status: 400 }
    );
  }

  if (err instanceof Error) {
    return NextResponse.json(
      { error: err.message, code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  return NextResponse.json(
    { error: "Terjadi kesalahan pada server.", code: "INTERNAL_ERROR" },
    { status: 500 }
  );
}
