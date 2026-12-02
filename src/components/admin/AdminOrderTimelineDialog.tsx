"use client";

import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/admin/ui/dialog";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Card, CardContent } from "@/components/admin/ui/card";
import { useGetAdminOrderTimelineQuery } from "@/redux/api/admin/adminOrderApi";
import { Loader2, Receipt, ShieldAlert, Landmark, Clock, PackageCheck, AlertCircle } from "lucide-react";

interface AdminOrderTimelineDialogProps {
  orderIdOrNumber: string | null;
  onClose: () => void;
}

export function AdminOrderTimelineDialog({
  orderIdOrNumber,
  onClose,
}: AdminOrderTimelineDialogProps) {
  const { data, isLoading, isError, error } = useGetAdminOrderTimelineQuery(orderIdOrNumber || "", {
    skip: !orderIdOrNumber,
  });

  const o = data?.order;

  return (
    <Dialog open={Boolean(orderIdOrNumber)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base">
            <Receipt className="size-4 text-primary" />
            <span>
              Dòng thời gian đơn hàng {o ? `#${o.orderNumber}` : orderIdOrNumber}
            </span>
          </DialogTitle>
          <DialogDescription className="text-xs">
            Theo dõi xuyên suốt giữ chỗ tồn kho, thanh toán, bàn giao, khiếu nại ATTP và bút toán Sổ cái kép thực tế.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin text-primary" />
            <span>Đang tải dòng thời gian và bút toán sổ cái...</span>
          </div>
        ) : isError || !data || !o ? (
          <div className="p-4 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive flex items-center gap-2">
            <AlertCircle className="size-4 shrink-0" />
            <span>{(error as any)?.data?.message || "Không tìm thấy thông tin dòng thời gian đơn hàng."}</span>
          </div>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Tổng hợp 3 lớp tiền + trạng thái */}
            <Card>
              <CardContent className="p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <span className="text-muted-foreground block">Trạng thái đơn</span>
                  <Badge variant="outline" className="mt-1 font-mono">{o.status}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground block">Thanh toán ({o.paymentMethod})</span>
                  <Badge variant="secondary" className="mt-1 font-mono">{o.paymentStatus}</Badge>
                </div>
                <div>
                  <span className="text-muted-foreground block">Tiền hàng (GMV)</span>
                  <strong className="text-sm font-bold">{o.merchandiseTotal.toLocaleString("vi-VN")}đ</strong>
                  <span className="block text-[11px] text-muted-foreground">
                    Phí sàn ({o.serviceFeePercentage}%): {o.serviceFee.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <div>
                  <span className="text-muted-foreground block">Khách thanh toán</span>
                  <strong className="text-sm font-bold text-primary">{o.totalPrice.toLocaleString("vi-VN")}đ</strong>
                  <span className="block text-[11px] text-muted-foreground">
                    Ship: {o.shippingFee.toLocaleString("vi-VN")}đ • Giảm: {o.discountAmount.toLocaleString("vi-VN")}đ
                  </span>
                </div>
              </CardContent>
            </Card>

            {/* Khách hàng, Quán, Lô */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg border bg-muted/30">
                <span className="text-muted-foreground block">Khách hàng</span>
                <strong className="block">{data.customer?.fullName || "—"}</strong>
                <span className="text-muted-foreground block truncate">{data.customer?.email}</span>
                <span className="text-muted-foreground block">{data.customer?.phone || ""}</span>
              </div>
              <div className="p-3 rounded-lg border bg-muted/30">
                <span className="text-muted-foreground block">Quán đối tác</span>
                <strong className="block">{data.partner?.businessName || "—"}</strong>
                <span className="text-muted-foreground block">
                  {data.partner?.verificationStatus} {data.partner?.isSuspended ? "• Đang đình chỉ" : ""}
                </span>
              </div>
              <div className="flex items-start gap-2.5 rounded-lg border bg-muted/30 p-3">
                <ManagementThumbnail src={data.listing?.imageUrls?.[0]} />
                <div className="min-w-0">
                  <span className="text-muted-foreground block">Lô món ăn ({o.quantity} phần)</span>
                  <strong className="block line-clamp-1">{data.listing?.title || "—"}</strong>
                  <span className="text-muted-foreground block">
                    {data.listing?.status}
                    {data.listing?.hiddenByAdmin ? " • Admin gỡ" : ""}
                    {data.listing?.safetySuspended ? " • Đình chỉ ATTP" : ""}
                  </span>
                </div>
              </div>
            </div>

            {/* Lịch sử trạng thái & Giữ chỗ */}
            <div className="space-y-2">
              <h4 className="font-bold flex items-center gap-1.5 text-foreground">
                <Clock className="size-3.5 text-primary" />
                Lịch sử chuyển trạng thái ({data.statusHistory.length})
              </h4>
              <div className="border rounded-lg divide-y">
                {data.statusHistory.map((h) => (
                  <div key={h.id} className="p-2.5 flex items-start justify-between gap-3">
                    <div>
                      <span className="font-mono font-semibold">
                        {h.oldStatus ? `${h.oldStatus} → ` : ""}
                        {h.newStatus}
                      </span>
                      {h.note && <p className="text-muted-foreground mt-0.5">{h.note}</p>}
                    </div>
                    <span className="text-[11px] text-muted-foreground whitespace-nowrap">
                      {new Date(h.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Giữ chỗ & Thanh toán & Ngân hàng */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <h4 className="font-bold flex items-center gap-1.5">
                  <PackageCheck className="size-3.5 text-primary" />
                  Giữ chỗ tồn kho ({data.reservations.length})
                </h4>
                <div className="border rounded-lg divide-y">
                  {data.reservations.map((r) => (
                    <div key={r.id} className="p-2 flex justify-between">
                      <div>
                        <span className="font-mono font-semibold">{r.status}</span> ({r.quantity} phần)
                        {r.note && <span className="block text-[11px] text-muted-foreground">{r.note}</span>}
                      </div>
                      <span className="text-[11px] text-muted-foreground">
                        {new Date(r.createdAt).toLocaleTimeString("vi-VN")}
                      </span>
                    </div>
                  ))}
                  {data.reservations.length === 0 && (
                    <div className="p-2 text-muted-foreground">Không có bản ghi giữ chỗ.</div>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <h4 className="font-bold flex items-center gap-1.5">
                  <Landmark className="size-3.5 text-primary" />
                  Thanh toán & Giao dịch NH ({data.payments.length})
                </h4>
                <div className="border rounded-lg divide-y">
                  {data.payments.map((p) => (
                    <div key={p.id} className="p-2 flex justify-between">
                      <div>
                        <span className="font-mono font-semibold">{p.method} • {p.status}</span>
                        {p.gatewayTransactionId && (
                          <span className="block text-[11px] font-mono text-muted-foreground">
                            Ref: {p.gatewayTransactionId}
                          </span>
                        )}
                      </div>
                      <span className="font-mono font-bold">{p.amount.toLocaleString("vi-VN")}đ</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Sự cố ATTP liên quan */}
            {data.safetyReports.length > 0 && (
              <div className="space-y-1.5">
                <h4 className="font-bold flex items-center gap-1.5 text-destructive">
                  <ShieldAlert className="size-3.5" />
                  Sự cố An toàn thực phẩm liên quan ({data.safetyReports.length})
                </h4>
                <div className="border border-destructive/20 bg-destructive/5 rounded-lg divide-y">
                  {data.safetyReports.map((s) => (
                    <div key={s.id} className="p-2.5 flex justify-between gap-2">
                      <div>
                        <span className="font-mono font-bold">#{s.reportNumber}</span> • {s.issueType} ({s.status})
                        {s.customerMessage && (
                          <p className="text-muted-foreground mt-0.5">{s.customerMessage}</p>
                        )}
                      </div>
                      <Badge variant="outline">TB: {s.notificationStatus || "PENDING"}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Bút toán sổ cái kép thực tế */}
            <div className="space-y-1.5">
              <h4 className="font-bold flex items-center gap-1.5">
                <Landmark className="size-3.5 text-primary" />
                Bút toán Sổ cái kép thực tế ({data.ledgerTransactions.length})
              </h4>
              {data.ledgerTransactions.length === 0 ? (
                <div className="p-3 border rounded-lg text-muted-foreground">
                  Chưa phát sinh bút toán sổ cái cho đơn hàng này.
                </div>
              ) : (
                <div className="space-y-2">
                  {data.ledgerTransactions.map((tx) => (
                    <div key={tx.id} className="border rounded-lg p-2.5 bg-muted/20 space-y-1.5">
                      <div className="flex justify-between font-semibold">
                        <span className="font-mono">
                          {tx.transactionNo} • {tx.type}
                        </span>
                        <span className="font-mono">{tx.amount.toLocaleString("vi-VN")}đ</span>
                      </div>
                      {tx.description && <p className="text-[11px] text-muted-foreground">{tx.description}</p>}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                        {tx.entries.map((e) => (
                          <div
                            key={e.id}
                            className="flex justify-between px-2 py-1 rounded bg-background border text-[11px] font-mono"
                          >
                            <span>
                              {e.entryType === "DEBIT" ? "Nợ" : "Có"} {e.accountCode}
                            </span>
                            <span>{e.amount.toLocaleString("vi-VN")}đ</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
