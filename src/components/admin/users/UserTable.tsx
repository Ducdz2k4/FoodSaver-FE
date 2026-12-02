"use client";

import React from "react";
import { ManagementThumbnail } from "@/components/common/ManagementThumbnail";
import { AdminUser, UserRole, UserStatus, PaginationMeta } from "@/types/admin";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/admin/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/admin/ui/dropdown-menu";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Card } from "@/components/admin/ui/card";
import { Skeleton } from "@/components/admin/ui/skeleton";
import {
  Users,
  MoreHorizontal,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  Ban,
  Phone,
  MapPin,
  ChevronLeft,
  ChevronRight,
  History,
  Store,
} from "lucide-react";

interface UserTableProps {
  users: AdminUser[];
  meta?: PaginationMeta;
  isLoading: boolean;
  isFetching: boolean;
  page: number;
  onPageChange: (page: number) => void;
  onEdit: (user: AdminUser) => void;
  onStatusChange: (user: AdminUser, status: UserStatus) => void;
  onRoleChange: (user: AdminUser, role: UserRole) => void;
  onDelete: (user: AdminUser) => void;
  onViewAudit: (user: AdminUser) => void;
  canManageAdmins: boolean;
  currentActorId?: string;
}

export function UserTable({
  users,
  meta,
  isLoading,
  isFetching,
  page,
  onPageChange,
  onEdit,
  onStatusChange,
  onRoleChange,
  onDelete,
  onViewAudit,
  canManageAdmins,
  currentActorId,
}: UserTableProps) {
  const renderRoleBadge = (user: AdminUser) => {
    const cap = user.partnerCapability || user.partnerProfile?.verificationStatus || "NONE";
    return (
      <div className="space-y-1">
        {user.role === "SYS_ADMIN" ? (
          <Badge className="bg-primary text-primary-foreground text-[10px]">SYS_ADMIN</Badge>
        ) : user.role === "ADMIN" ? (
          <Badge variant="secondary" className="text-[10px]">ADMIN</Badge>
        ) : (
          <Badge variant="outline" className="text-[10px]">USER</Badge>
        )}

        {cap !== "NONE" && (
          <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-medium">
            <Store className="size-3 shrink-0" />
            <span>
              {cap === "VERIFIED"
                ? user.partnerProfile?.businessName || "Quán Verified"
                : `Hồ sơ quán: ${cap}`}
            </span>
          </div>
        )}
      </div>
    );
  };

  const renderStatusBadge = (status: UserStatus) => {
    switch (status) {
      case "ACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
            <span className="size-2 rounded-full bg-emerald-500" />
            Hoạt động
          </span>
        );
      case "INACTIVE":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <span className="size-2 rounded-full bg-muted-foreground" />
            Tạm ngưng
          </span>
        );
      case "BANNED":
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive">
            <span className="size-2 rounded-full bg-destructive" />
            Bị khóa
          </span>
        );
    }
  };

  return (
    <Card className="border-border overflow-hidden">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs font-bold">Người dùng</TableHead>
              <TableHead className="text-xs font-bold">Quyền &amp; Hồ sơ quán</TableHead>
              <TableHead className="text-xs font-bold">Trạng thái</TableHead>
              <TableHead className="text-xs font-bold">Liên hệ &amp; Địa chỉ</TableHead>
              <TableHead className="text-xs font-bold">Ngày tham gia</TableHead>
              <TableHead className="text-xs font-bold text-right">Thao tác</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              [...Array(5)].map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-9 w-44" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="text-right"><Skeleton className="h-8 w-8 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : users.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-44 text-center">
                  <div className="flex flex-col items-center justify-center text-muted-foreground gap-2">
                    <Users className="size-8 opacity-40" />
                    <p className="text-sm font-semibold">Không tìm thấy người dùng nào</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const initials = user.fullName
                  ? user.fullName.split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()
                  : "FS";
                const isSelf = user.id === currentActorId;
                const isTargetAdmin = user.role === "ADMIN" || user.role === "SYS_ADMIN";
                const canOperateTarget = canManageAdmins || !isTargetAdmin;

                return (
                  <TableRow key={user.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ManagementThumbnail
                          src={user.avatar}
                          className="size-9 rounded-full"
                          fallback={<span className="text-xs font-bold text-primary">{initials}</span>}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-xs text-foreground truncate">
                            {user.fullName || "Chưa cập nhật"} {isSelf ? "(Bạn)" : ""}
                          </p>
                          <p className="text-[11px] text-muted-foreground truncate">{user.email}</p>
                        </div>
                      </div>
                    </TableCell>

                    <TableCell>{renderRoleBadge(user)}</TableCell>
                    <TableCell>{renderStatusBadge(user.status)}</TableCell>

                    <TableCell>
                      <div className="space-y-0.5 text-xs text-muted-foreground">
                        {user.phone ? (
                          <div className="flex items-center gap-1">
                            <Phone className="size-3" />
                            <span>{user.phone}</span>
                          </div>
                        ) : (
                          <span className="italic">Chưa có SĐT</span>
                        )}
                        {user.address && (
                          <div className="flex items-center gap-1 text-[11px] truncate max-w-xs">
                            <MapPin className="size-3 shrink-0" />
                            <span className="truncate">{user.address}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="text-xs text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString("vi-VN")}
                    </TableCell>

                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-52 text-xs">
                          <DropdownMenuLabel>Tùy chọn</DropdownMenuLabel>

                          <DropdownMenuItem onClick={() => onViewAudit(user)} className="gap-2 cursor-pointer">
                            <History className="size-3.5" />
                            <span>Lịch sử thay đổi quyền</span>
                          </DropdownMenuItem>

                          <DropdownMenuItem
                            disabled={!canOperateTarget}
                            onClick={() => onEdit(user)}
                            className="gap-2 cursor-pointer"
                          >
                            <Edit2 className="size-3.5" />
                            <span>Chỉnh sửa thông tin</span>
                          </DropdownMenuItem>

                          {canManageAdmins && !isSelf && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase">
                                Đổi quyền (SYS_ADMIN)
                              </DropdownMenuLabel>
                              {user.role !== "USER" && (
                                <DropdownMenuItem onClick={() => onRoleChange(user, "USER")} className="cursor-pointer">
                                  Chuyển thành USER
                                </DropdownMenuItem>
                              )}
                              {user.role !== "ADMIN" && (
                                <DropdownMenuItem onClick={() => onRoleChange(user, "ADMIN")} className="cursor-pointer">
                                  Cấp quyền ADMIN
                                </DropdownMenuItem>
                              )}
                              {user.role !== "SYS_ADMIN" && (
                                <DropdownMenuItem onClick={() => onRoleChange(user, "SYS_ADMIN")} className="cursor-pointer font-bold text-primary">
                                  Cấp quyền SYS_ADMIN
                                </DropdownMenuItem>
                              )}
                            </>
                          )}

                          {!isSelf && canOperateTarget && (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase">
                                Đổi trạng thái
                              </DropdownMenuLabel>
                              {user.status !== "ACTIVE" && (
                                <DropdownMenuItem onClick={() => onStatusChange(user, "ACTIVE")} className="gap-2 text-emerald-600 cursor-pointer">
                                  <CheckCircle className="size-3.5" />
                                  <span>Kích hoạt tài khoản</span>
                                </DropdownMenuItem>
                              )}
                              {user.status !== "INACTIVE" && (
                                <DropdownMenuItem onClick={() => onStatusChange(user, "INACTIVE")} className="gap-2 cursor-pointer">
                                  <Clock className="size-3.5" />
                                  <span>Vô hiệu hóa (INACTIVE)</span>
                                </DropdownMenuItem>
                              )}
                              {user.status !== "BANNED" && (
                                <DropdownMenuItem onClick={() => onStatusChange(user, "BANNED")} className="gap-2 text-destructive cursor-pointer">
                                  <Ban className="size-3.5" />
                                  <span>Khóa tài khoản (BANNED)</span>
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => onDelete(user)}
                                className="gap-2 text-destructive focus:bg-destructive/10 cursor-pointer"
                              >
                                <Trash2 className="size-3.5" />
                                <span>Vô hiệu hóa / Xóa an toàn</span>
                              </DropdownMenuItem>
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <div>
            Trang <strong>{meta.page}</strong> / <strong>{meta.totalPages}</strong> (Tổng {meta.total} tài khoản)
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(Math.max(1, page - 1))}
              disabled={page <= 1 || isFetching}
              className="gap-1 text-xs"
            >
              <ChevronLeft className="size-3.5" />
              <span>Trước</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPageChange(Math.min(meta.totalPages, page + 1))}
              disabled={page >= meta.totalPages || isFetching}
              className="gap-1 text-xs"
            >
              <span>Sau</span>
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
