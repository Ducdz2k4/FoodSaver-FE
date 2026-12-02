"use client";

import Link from "next/link";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartLegend, ChartLegendContent, ChartTooltip, ChartTooltipContent } from "@/components/admin/ui/chart";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { AdminEmptyState } from "@/components/admin";
import { count, rankValue, RANK_LABELS } from "./PartnerReportControls";
import type { MetricPoint, PartnerPortfolioRow, PeriodInput, RankMetric } from "@/redux/api/admin/adminPartnerPortfolioApi";

export function RankingChart({ rows, metric, period }: { rows: PartnerPortfolioRow[]; metric: RankMetric; period: PeriodInput }) {
  const data = rows.map((row) => ({ name: row.name, value: row.metrics[metric], id: row.id }));
  return <Card>
    <CardHeader><CardTitle>Top đối tác theo {RANK_LABELS[metric].toLowerCase()}</CardTitle></CardHeader>
    <CardContent>
      {!data.length ? <AdminEmptyState title="Chưa có quán đủ dữ liệu" description="Thử chọn kỳ dài hơn hoặc đổi chỉ số." /> : <>
        <ChartContainer config={{ value: { label: RANK_LABELS[metric], color: "var(--chart-1)" } }} className="h-72 w-full">
          <BarChart accessibilityLayer data={data} layout="vertical" margin={{ right: 12, left: 6 }}>
            <CartesianGrid horizontal={false} />
            <XAxis type="number" tickFormatter={(value) => rankValue(metric, value)} />
            <YAxis type="category" dataKey="name" width={105} tickFormatter={(value: string) => value.length > 15 ? value.slice(0, 14) + "…" : value} tickLine={false} />
            <ChartTooltip content={<ChartTooltipContent formatter={(value) => rankValue(metric, Number(value))} />} />
            <Bar dataKey="value" fill="var(--color-value)" radius={4} />
          </BarChart>
        </ChartContainer>
        <ol className="mt-4 grid gap-2 text-xs sm:grid-cols-2">
          {rows.map((row) => <li key={row.id} className="flex justify-between gap-2 rounded-md border px-2 py-1.5">
            <Link className="min-w-0 truncate underline-offset-4 hover:underline" href={{ pathname: `/admin/partners/${row.id}`, query: period }}>
              {row.rank}. {row.name}
            </Link>
            <span className="shrink-0">{rankValue(metric, row.metrics[metric])}</span>
          </li>)}
        </ol>
      </>}
    </CardContent>
  </Card>;
}

type SeriesKey = "gmv" | "orders" | "portions" | "feeNet" | "feeCollected" | "codAccrued" | "codOffset";

export function PartnerTrend({ title, data, keys, money = false }: {
  title: string; data: MetricPoint[]; keys: Array<[SeriesKey, string]>; money?: boolean;
}) {
  const config = Object.fromEntries(keys.map(([key, label], i) => [key, { label, color: `var(--chart-${i + 1})` }]));
  const hasData = data.some((point) => keys.some(([key]) => Number(point[key]) !== 0));
  return <Card>
    <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
    <CardContent>
      {!hasData ? <AdminEmptyState title="Chưa phát sinh trong kỳ" /> : <>
        <ChartContainer config={config} className="h-64 w-full">
          <BarChart accessibilityLayer data={data}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="day" tickFormatter={(date: string) => date.slice(5)} minTickGap={16} tickLine={false} />
            <YAxis tickFormatter={(value: number) => money ? `${count(value / 1000)}k` : count(value)} width={58} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <ChartLegend content={<ChartLegendContent />} />
            {keys.map(([key]) => <Bar key={key} dataKey={key} fill={`var(--color-${key})`} radius={3} />)}
          </BarChart>
        </ChartContainer>
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer text-muted-foreground">Xem số liệu {money ? "(VND)" : "từng kỳ"}</summary>
          <div className="mt-2 max-h-56 overflow-auto">
            <table className="w-full text-right">
              <thead><tr><th className="text-left">Từ ngày</th>{keys.map(([key, label]) => <th key={key}>{label}</th>)}</tr></thead>
              <tbody>{data.map((row) => <tr className="border-t" key={row.day}>
                <td className="text-left">{row.day}</td>{keys.map(([key]) => <td key={key}>{count(Number(row[key]))}</td>)}
              </tr>)}</tbody>
            </table>
          </div>
        </details>
      </>}
    </CardContent>
  </Card>;
}
