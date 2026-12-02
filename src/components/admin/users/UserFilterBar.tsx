"use client";

import React, { useState } from "react";
import { Search, Plus, RefreshCw } from "lucide-react";
import { UserRole, UserStatus } from "@/types/admin";
import { PartnerCapability } from "@/types/contract";
import { Input } from "@/components/admin/ui/input";
import { Button } from "@/components/admin/ui/button";
import { Card, CardContent } from "@/components/admin/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/admin/ui/select";

interface UserFilterBarProps {
  onSearch: (query: string) => void;
  selectedRole: UserRole | "ALL";
  onRoleChange: (role: UserRole | "ALL") => void;
  selectedStatus: UserStatus | "ALL";
  onStatusChange: (status: UserStatus | "ALL") => void;
  selectedPartnerCapability: PartnerCapability | "ALL";
  onPartnerCapabilityChange: (cap: PartnerCapability | "ALL") => void;
  onRefresh: () => void;
  isFetching: boolean;
  onCreateOpen: () => void;
}

export function UserFilterBar({
  onSearch,
  selectedRole,
  onRoleChange,
  selectedStatus,
  onStatusChange,
  selectedPartnerCapability,
  onPartnerCapabilityChange,
  onRefresh,
  isFetching,
  onCreateOpen,
}: UserFilterBarProps) {
  const [inputVal, setInputVal] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(inputVal);
  };

  return (
    <Card className="border-border">
      <CardContent className="p-4 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3">
        <form onSubmit={handleSubmit} className="flex-1 flex items-center gap-2 max-w-md">
          <div className="relative flex-1">
            <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              type="text"
              placeholder="Tìm theo tên hoặc email..."
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm" className="text-xs font-semibold">
            Tìm
          </Button>
          {inputVal && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setInputVal("");
                onSearch("");
              }}
              className="text-xs text-muted-foreground"
            >
              Xóa
            </Button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <Select value={selectedRole} onValueChange={(val) => onRoleChange(val as UserRole | "ALL")}>
            <SelectTrigger className="w-40 text-xs h-9">
              <SelectValue placeholder="Vai trò" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả vai trò</SelectItem>
              <SelectItem value="USER">Người dùng (USER)</SelectItem>
              <SelectItem value="ADMIN">Vận hành (ADMIN)</SelectItem>
              <SelectItem value="SYS_ADMIN">Hệ thống (SYS_ADMIN)</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={selectedPartnerCapability}
            onValueChange={(val) => onPartnerCapabilityChange(val as PartnerCapability | "ALL")}
          >
            <SelectTrigger className="w-44 text-xs h-9">
              <SelectValue placeholder="Hồ sơ quán" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Mọi trạng thái quán</SelectItem>
              <SelectItem value="VERIFIED">Quán đã xác minh</SelectItem>
              <SelectItem value="PENDING">Quán chờ duyệt</SelectItem>
              <SelectItem value="REJECTED">Quán bị từ chối</SelectItem>
              <SelectItem value="NONE">Chưa đăng ký quán</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={(val) => onStatusChange(val as UserStatus | "ALL")}>
            <SelectTrigger className="w-40 text-xs h-9">
              <SelectValue placeholder="Trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
              <SelectItem value="ACTIVE">Hoạt động (ACTIVE)</SelectItem>
              <SelectItem value="INACTIVE">Tạm ngưng (INACTIVE)</SelectItem>
              <SelectItem value="BANNED">Bị khóa (BANNED)</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" onClick={onRefresh} disabled={isFetching} className="text-xs gap-1.5 h-9">
            <RefreshCw className={`size-3.5 ${isFetching ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Làm mới</span>
          </Button>

          <Button size="sm" onClick={onCreateOpen} className="text-xs font-bold gap-1.5 h-9">
            <Plus className="size-4" />
            <span>Thêm mới</span>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
