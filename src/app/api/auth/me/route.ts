import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 200 });
  }

  const customer = user.customerId
    ? await prisma.customer.findUnique({
        where: { id: user.customerId },
        select: {
          id: true,
          kodeCustomer: true,
          namaLengkap: true,
          statusVerifikasi: true,
          catatanVerifikasi: true,
        },
      })
    : null;

  return NextResponse.json({ user, customer });
}
