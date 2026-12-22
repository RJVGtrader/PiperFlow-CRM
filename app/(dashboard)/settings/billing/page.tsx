import type { Metadata } from "next";

import { redirect } from "next/navigation";

import { BillingSettings } from "@/components/settings/billing-settings";
import { getLeadCounts } from "@/lib/dashboard/queries";
import { getActiveWorkspace, getSubscription } from "@/lib/workspaces/queries";

export const metadata: Metadata = {
  title: "Plano e cobrança",
};

export default async function BillingPage() {
  const workspace = await getActiveWorkspace();
  if (!workspace) redirect("/onboarding");

  const [subscription, leadCounts] = await Promise.all([
    getSubscription(workspace.id),
    getLeadCounts(workspace.id),
  ]);

  return <BillingSettings subscription={subscription} leadCount={leadCounts.total} />;
}
