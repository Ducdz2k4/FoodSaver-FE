"use client";

import React, { useState, useEffect } from "react";
import { AdminPageHeader, AdminStatCard } from "@/components/admin";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/admin/ui/card";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import {
  Database,
  Server,
  Cpu,
  RefreshCw,
  Activity,
  AlertTriangle,
  Clock,
} from "lucide-react";
import {
  useGetAdminSystemHealthQuery,
  SystemHealthResponse,
  ServiceHealthStatus,
} from "@/redux/api/admin/adminDashboardApi";
import { toast } from "sonner";

const STATUS_BADGE_MAP: Record<
  ServiceHealthStatus,
  { label: string; variant: "default" | "secondary" | "destructive" | "outline" }
> = {
  HEALTHY: { label: "Hoạt động", variant: "default" },
  DEGRADED: { label: "Suy giảm", variant: "secondary" },
  UNAVAILABLE: { label: "Không sẵn sàng", variant: "destructive" },
  UNMEASURED: { label: "Chưa đo", variant: "outline" },
};

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  api: <Server className="size-5" />,
  database: <Database className="size-5" />,
  socket: <Cpu className="size-5" />,
  ai: <Activity className="size-5" />,
};

export default function AdminSystemHealthPage() {
  const { data: healthData, isLoading, isFetching, isError, refetch } = useGetAdminSystemHealthQuery();
  const [lastSnapshot, setLastSnapshot] = useState<SystemHealthResponse | null>(null);
  const [refreshFailedAt, setRefreshFailedAt] = useState<string | null>(null);

  useEffect(() => {
    if (healthData) {
      setLastSnapshot(healthData);
      setRefreshFailedAt(null);
    }
  }, [healthData]);

  useEffect(() => {
    if (isError) {
      setRefreshFailedAt(new Date().toISOString());
    }
  }, [isError]);

  const handleRefresh = async () => {
    try {
      const res = await refetch().unwrap();
      setLastSnapshot(res);
      setRefreshFailedAt(null);
      toast.success("Đã cập nhật kết quả đo sức khỏe hệ thống.");
    } catch {
      setRefreshFailedAt(new Date().toISOString());
      toast.error("Kiểm tra thất bại — đang giữ nguyên kết quả đo cũ.");
    }
  };

  const displayData = healthData || lastSnapshot;
  const services = displayData?.services || [
    {
      key: "api",
      name: "Backend Express Server",
      status: "UNMEASURED" as const,
      statusLabel: "Chưa đo",
      latencyMs: null,
      observedAt: "",
      message: "Chưa có dữ liệu đo.",
      impactedCapabilities: [],
    },
    {
      key: "database",
      name: "MySQL 8.0 Database",
      status: "UNMEASURED" as const,
      statusLabel: "Chưa đo",
      latencyMs: null,
      observedAt: "",
      message: "Chưa có dữ liệu đo.",
      impactedCapabilities: [],
    },
    {
      key: "socket",
      name: "Socket.IO Realtime",
      status: "UNMEASURED" as const,
      statusLabel: "Chưa đo",
      latencyMs: null,
      observedAt: "",
      message: "Chưa có dữ liệu đo.",
      impactedCapabilities: [],
    },
    {
      key: "ai",
      name: "AI Decision Engine (JEV)",
      status: "UNMEASURED" as const,
      statusLabel: "Chưa đo",
      latencyMs: null,
      observedAt: "",
      message: "Chưa có dữ liệu đo.",
      impactedCapabilities: [],
    },
  ];

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      <AdminPageHeader
        title="Giám sát sức khỏe hệ thống"
        description="Mỗi dịch vụ hiển thị kết quả đo thực tế: Hoạt động, Suy giảm, Không sẵn sàng hoặc Chưa đo; không suy diễn chéo và không lộ bí mật kết nối."
      >
        <Button
          variant="outline"
          size="sm"
          disabled={isLoading || isFetching}
          onClick={handleRefresh}
          className="gap-1.5 text-xs h-9 cursor-pointer"
        >
          <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
          <span>Kiểm tra lại</span>
        </Button>
      </AdminPageHeader>

      {refreshFailedAt && (
        <div className="p-3.5 rounded-lg border border-destructive/40 bg-destructive/5 text-xs text-destructive flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0" />
            <span>
              <strong>Lần kiểm tra lúc {new Date(refreshFailedAt).toLocaleTimeString("vi-VN")} thất bại</strong> (mất kết nối tới Backend).
              {lastSnapshot
                ? ` Đang hiển thị kết quả đo cũ lúc ${new Date(lastSnapshot.observedAt).toLocaleString("vi-VN")}.`
                : " Chưa có kết quả đo trước đó."}
            </span>
          </div>
          <Badge variant="destructive">Kết quả cũ / Lỗi làm mới</Badge>
        </div>
      )}

      {/* 4 Service Health Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {services.map((svc) => {
          const badge = STATUS_BADGE_MAP[svc.status] || STATUS_BADGE_MAP.UNMEASURED;
          return (
            <AdminStatCard
              key={svc.key}
              title={svc.name}
              value={svc.statusLabel}
              icon={SERVICE_ICONS[svc.key] || <Activity className="size-5" />}
              description={
                svc.latencyMs !== null && svc.observedAt
                  ? `Độ trễ: ${svc.latencyMs}ms • Đo lúc ${new Date(svc.observedAt).toLocaleTimeString("vi-VN")}`
                  : svc.observedAt
                  ? `Đo lúc ${new Date(svc.observedAt).toLocaleTimeString("vi-VN")}`
                  : badge.label
              }
            />
          );
        })}
      </div>

      {/* Chi tiết tác động vận hành từng dịch vụ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {services.map((svc) => {
          const badge = STATUS_BADGE_MAP[svc.status] || STATUS_BADGE_MAP.UNMEASURED;
          return (
            <Card key={svc.key}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2">
                    {SERVICE_ICONS[svc.key]}
                    <span>{svc.name}</span>
                  </CardTitle>
                  <Badge variant={badge.variant}>{svc.statusLabel}</Badge>
                </div>
                <CardDescription className="text-xs flex items-center gap-1">
                  <Clock className="size-3" />
                  <span>
                    Quan sát: {svc.observedAt ? new Date(svc.observedAt).toLocaleString("vi-VN") : "Chưa đo"}
                  </span>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2 text-xs">
                <p className="text-foreground">{svc.message}</p>
                {svc.impactedCapabilities.length > 0 ? (
                  <div className="p-2.5 rounded-lg bg-destructive/5 border border-destructive/20 space-y-1">
                    <span className="font-semibold text-destructive block">Khả năng bị ảnh hưởng:</span>
                    <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                      {svc.impactedCapabilities.map((cap, idx) => (
                        <li key={idx}>{cap}</li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Không ghi nhận gián đoạn nghiệp vụ.</p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
