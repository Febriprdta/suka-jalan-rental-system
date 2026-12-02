import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { apiError } from "@/lib/api-response";

export async function GET(request: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get("entityType") || undefined;

    const logs = await prisma.auditLog.findMany({
      where: entityType ? { entityType } : undefined,
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        user: { select: { namaUser: true, email: true } },
      },
    });

    return NextResponse.json({ logs });
  } catch (err) {
    return apiError(err);
  }
}
