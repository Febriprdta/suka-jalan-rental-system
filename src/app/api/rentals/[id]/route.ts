import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { assertCanAccessCustomer } from "@/lib/rbac";
import { apiError } from "@/lib/api-response";
import { checkHandoverEligibility } from "@/lib/services/handover";
import { getInspectionComparison } from "@/lib/services/return";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;

    const comparison = await getInspectionComparison(id);
    assertCanAccessCustomer(user, comparison.rental.booking.customerId);

    const eligibility = await checkHandoverEligibility(id);

    return NextResponse.json({
      ...comparison,
      eligibility: {
        eligible: eligibility.eligible,
        reasons: eligibility.reasons,
      },
      paymentSummary: eligibility.paymentSummary,
    });
  } catch (err) {
    return apiError(err);
  }
}
