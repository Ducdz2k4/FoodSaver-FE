import { PartnerInsightsView } from "@/components/admin/partners/PartnerInsightsView";

export default async function PartnerPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string; to?: string }>;
}) {
  const [{ id }, { from, to }] = await Promise.all([params, searchParams]);
  return <PartnerInsightsView key={id} id={id} suppliedPeriod={typeof from === "string" && typeof to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(from) && /^\d{4}-\d{2}-\d{2}$/.test(to) ? { from, to } : undefined} />;
}
