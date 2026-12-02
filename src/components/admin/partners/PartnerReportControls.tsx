"use client";

import { useState } from "react";
import { Input } from "@/components/admin/ui/input";
import { Button } from "@/components/admin/ui/button";
import { Label } from "@/components/admin/ui/label";
import { Badge } from "@/components/admin/ui/badge";
import type { PartnerIdentity, PeriodInput, RankMetric } from "@/redux/api/admin/adminPartnerPortfolioApi";

export const RANK_LABELS: Record<RankMetric, string> = {
  feeNet: "Phí ròng ghi nhận", feeCollected: "Phí đã thu", gmv: "GMV", orders: "Đơn hoàn tất",
  portions: "Phần giải cứu", completionRate: "Tỷ lệ hoàn tất", rating: "Đánh giá trung bình", sellThrough: "Tỷ lệ bán hết",
};
export const BUSINESS_LABELS: Record<string, string> = {
  BAKERY: "Tiệm bánh", RESTAURANT: "Nhà hàng", CONVENIENCE_STORE: "Cửa hàng tiện lợi",
  SUPERMARKET: "Siêu thị", OTHER: "Khác",
};

const day = 86400000;
const dayLabel = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit" });
const dateTime = new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });
const number = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 2 });
export const vnd = (value: number | string) => number.format(Number(value)) + "đ";
export const count = (value: number) => number.format(value);
export const formatDate = (value?: string | null) => value ? dateTime.format(new Date(value)) : "—";

export function initialPeriod(days = 30): PeriodInput {
  const now = Date.now();
  return { from: dayLabel.format(now - (days - 1) * day), to: dayLabel.format(now) };
}

export function rankValue(metric: RankMetric, value: number | null) {
  if (value == null) return "—";
  if (metric === "feeNet" || metric === "feeCollected" || metric === "gmv") return vnd(value);
  if (metric === "completionRate" || metric === "sellThrough") return `${count(value * 100)}%`;
  return metric === "rating" ? `${count(value)}/5` : count(value);
}

export function PeriodPicker({ period, onChange }: { period: PeriodInput; onChange: (date: PeriodInput) => void }) {
  const [draft, setDraft] = useState(period);
  const end = initialPeriod(1).to;
  const span = (Date.parse(draft.to) - Date.parse(draft.from)) / day + 1;
  const invalid = !draft.from || !draft.to || !(span >= 1 && span <= 366) || draft.to > end;

  return (
    <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => { event.preventDefault(); if (!invalid) onChange(draft); }}>
      {[7, 30, 90].map((days) => (
        <Button key={days} type="button" size="sm" variant="outline" onClick={() => {
          const next = initialPeriod(days); setDraft(next); onChange(next);
        }}>{days} ngày</Button>
      ))}
      <div className="space-y-1">
        <Label htmlFor="partner-report-from">Từ ngày</Label>
        <Input id="partner-report-from" type="date" max={end} value={draft.from} onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
      </div>
      <div className="space-y-1">
        <Label htmlFor="partner-report-to">Đến ngày</Label>
        <Input id="partner-report-to" type="date" max={end} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
      </div>
      <Button size="sm" type="submit" disabled={invalid}>Áp dụng</Button>
      {invalid && <p className="basis-full text-xs text-destructive">Chọn kỳ hợp lệ từ 1 đến 366 ngày, tối đa đến hôm nay.</p>}
    </form>
  );
}

export function PartnerStatus({ partner }: { partner: PartnerIdentity }) {
  if (partner.verificationStatus === "PENDING") return <Badge variant="outline">Chờ duyệt</Badge>;
  if (partner.verificationStatus === "REJECTED") return <Badge variant="outline">Từ chối</Badge>;
  const suspended = partner.suspendedScope === "CASH_ORDERS" ? "Cấm COD"
    : partner.suspendedScope === "NEW_LISTINGS" ? "Cấm đăng lô mới" : "Đình chỉ bán";
  return <Badge variant={partner.isSuspended ? "destructive" : partner.isOpen ? "secondary" : "outline"}>
    {partner.isSuspended ? suspended : partner.isOpen ? "Đang mở" : "Tạm nghỉ"}
  </Badge>;
}

export function ReportPagination({ page, hasNext, total, onPage }: {
  page: number; hasNext: boolean; total?: number; onPage: (page: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-t p-3 text-xs text-muted-foreground">
      <span>Trang {page}{total === undefined ? "" : ` · ${total} kết quả`}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>Trước</Button>
        <Button variant="outline" size="sm" disabled={!hasNext} onClick={() => onPage(page + 1)}>Sau</Button>
      </div>
    </div>
  );
}
