"use client";

import React from "react";
import { useGetPublicSettingsQuery } from "@/redux/api/admin/adminDashboardApi";

export function AdminFooter() {
  const { data: settings } = useGetPublicSettingsQuery();
  const appName = settings?.appName || "FoodSaver Vietnam";
  const supportHotline = settings?.supportHotline || "1900 6868";
  const adminEmail = settings?.adminEmail || "admin@foodsaver.vn";

  return (
    <footer className="border-t py-3.5 px-4 md:px-6 lg:px-8 text-xs text-muted-foreground flex flex-col sm:flex-row items-center justify-between gap-2 mt-auto bg-card/40 backdrop-blur-xs">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-foreground">Hệ Thống Quản Trị {appName}</span>
        <span>•</span>
        <span>Hotline: {supportHotline}</span>
        <span>•</span>
        <span>{adminEmail}</span>
      </div>
      <div>
        <span>Nền tảng giải cứu thực phẩm an toàn © 2026</span>
      </div>
    </footer>
  );
}
