"use client";

import React, { useState, useMemo } from "react";
import {
  useGetUsersQuery,
  useCreateUserMutation,
  useUpdateUserMutation,
  useUpdateUserStatusMutation,
  useUpdateUserRoleMutation,
  useDeleteUserMutation,
  useGetUserAuditLogsQuery,
} from "@/redux/api/admin";
import {
  AdminUser,
  UserRole,
  UserStatus,
  CreateUserPayload,
  UpdateUserPayload,
} from "@/types/admin";
import { PartnerCapability } from "@/types/contract";
import {
  UserStatsCards,
  UserFilterBar,
  UserTable,
  CreateUserDialog,
  EditUserDialog,
  DeleteUserDialog,
} from "@/components/admin/users";
import { AdminPageHeader } from "@/components/admin";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/admin/ui/dialog";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import { Badge } from "@/components/admin/ui/badge";
import { useAuth } from "@/context/AuthContext";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const canManageAdmins = currentUser?.role?.toUpperCase() === "SYS_ADMIN";

  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<UserRole | "ALL">("ALL");
  const [status, setStatus] = useState<UserStatus | "ALL">("ALL");
  const [partnerCapability, setPartnerCapability] = useState<PartnerCapability | "ALL">("ALL");

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminUser | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminUser | null>(null);
  const [auditTarget, setAuditTarget] = useState<AdminUser | null>(null);

  // Reason dialog for quick status/role changes
  const [pendingAction, setPendingAction] = useState<{
    type: "STATUS" | "ROLE";
    user: AdminUser;
    nextValue: UserStatus | UserRole;
  } | null>(null);
  const [actionReason, setActionReason] = useState("");

  const { data: usersResponse, isLoading, isFetching, isError, refetch } = useGetUsersQuery({
    page,
    limit,
    search,
    role,
    status,
    partnerCapability,
  });

  const { data: auditLogs = [], isLoading: isAuditLoading } = useGetUserAuditLogsQuery(
    auditTarget?.id || "",
    { skip: !auditTarget }
  );

  const [createUser, { isLoading: isCreating }] = useCreateUserMutation();
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [updateUserStatus, { isLoading: isUpdatingStatus }] = useUpdateUserStatusMutation();
  const [updateUserRole, { isLoading: isUpdatingRole }] = useUpdateUserRoleMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteUserMutation();

  const users = useMemo(() => usersResponse?.data || [], [usersResponse?.data]);
  const meta = usersResponse?.meta;
  const globalStats = meta?.stats || {
    total: meta?.total ?? users.length,
    customersCount: 0,
    verifiedPartnersCount: 0,
    adminStaffCount: 0,
    bannedOrInactiveCount: 0,
  };

  const handleCreateSubmit = async (payload: CreateUserPayload) => {
    try {
      await createUser(payload).unwrap();
      toast.success("Tạo tài khoản mới thành công!");
    } catch (error: any) {
      toast.error(error?.data?.message || "Không thể tạo tài khoản người dùng.");
      throw error;
    }
  };

  const handleEditSubmit = async (payload: UpdateUserPayload) => {
    try {
      await updateUser(payload).unwrap();
      toast.success("Cập nhật thông tin thành công!");
    } catch (error: any) {
      toast.error(error?.data?.message || "Cập nhật thất bại.");
      throw error;
    }
  };

  const handleConfirmPendingAction = async () => {
    if (!pendingAction) return;
    if (!actionReason.trim()) {
      toast.error("Vui lòng ghi rõ lý do thay đổi để lưu lịch sử kiểm toán.");
      return;
    }
    try {
      if (pendingAction.type === "STATUS") {
        await updateUserStatus({
          id: pendingAction.user.id,
          status: pendingAction.nextValue as UserStatus,
          reason: actionReason.trim(),
        }).unwrap();
        toast.success(`Đã cập nhật trạng thái thành ${pendingAction.nextValue}`);
      } else {
        await updateUserRole({
          id: pendingAction.user.id,
          role: pendingAction.nextValue as UserRole,
          reason: actionReason.trim(),
        }).unwrap();
        toast.success(`Đã cập nhật vai trò thành ${pendingAction.nextValue}`);
      }
      setPendingAction(null);
      setActionReason("");
    } catch (error: any) {
      toast.error(error?.data?.message || "Thao tác thất bại.");
    }
  };

  const handleDeleteConfirm = async (reason?: string) => {
    if (!deleteTarget) return;
    try {
      const res = await deleteUser({ id: deleteTarget.id, reason }).unwrap();
      toast.success(res.message || "Đã xử lý tài khoản thành công.");
      setDeleteTarget(null);
    } catch (error: any) {
      toast.error(error?.data?.message || "Không thể xử lý tài khoản.");
    }
  };

  return (
    <div className="p-4 lg:p-6 space-y-6">
      <AdminPageHeader
        title="Quản lý người dùng & quyền quản trị"
        badge={canManageAdmins ? "SYS_ADMIN" : "ADMIN"}
        description="Thống kê toàn hệ thống, tách biệt quyền quản trị với hồ sơ đối tác bán hàng, bảo vệ tài khoản SYS_ADMIN cuối cùng và ghi nhận Audit Log."
      />

      {isError && (
        <div className="p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-xs text-destructive">
          Không thể tải danh sách người dùng.
        </div>
      )}

      <UserStatsCards
        total={globalStats.total}
        customersCount={globalStats.customersCount}
        verifiedPartnersCount={globalStats.verifiedPartnersCount}
        adminStaffCount={globalStats.adminStaffCount}
        bannedOrInactiveCount={globalStats.bannedOrInactiveCount}
      />

      <UserFilterBar
        onSearch={(q) => {
          setSearch(q);
          setPage(1);
        }}
        selectedRole={role}
        onRoleChange={(r) => {
          setRole(r);
          setPage(1);
        }}
        selectedStatus={status}
        onStatusChange={(s) => {
          setStatus(s);
          setPage(1);
        }}
        selectedPartnerCapability={partnerCapability}
        onPartnerCapabilityChange={(cap) => {
          setPartnerCapability(cap);
          setPage(1);
        }}
        onRefresh={() => refetch()}
        isFetching={isFetching}
        onCreateOpen={() => setCreateOpen(true)}
      />

      <UserTable
        users={users}
        meta={meta}
        isLoading={isLoading}
        isFetching={isFetching}
        page={page}
        onPageChange={setPage}
        onEdit={(u) => setEditTarget(u)}
        onStatusChange={(u, nextStatus) => {
          setPendingAction({ type: "STATUS", user: u, nextValue: nextStatus });
          setActionReason("");
        }}
        onRoleChange={(u, nextRole) => {
          setPendingAction({ type: "ROLE", user: u, nextValue: nextRole });
          setActionReason("");
        }}
        onDelete={(u) => setDeleteTarget(u)}
        onViewAudit={(u) => setAuditTarget(u)}
        canManageAdmins={canManageAdmins}
        currentActorId={currentUser?.id}
      />

      <CreateUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreateSubmit}
        isLoading={isCreating}
        canManageAdmins={canManageAdmins}
      />

      <EditUserDialog
        user={editTarget}
        onClose={() => setEditTarget(null)}
        onSubmit={handleEditSubmit}
        isLoading={isUpdating}
        canManageAdmins={canManageAdmins}
        currentActorId={currentUser?.id}
      />

      <DeleteUserDialog
        user={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        isLoading={isDeleting}
      />

      {/* Modal nhập lý do thay đổi trạng thái / vai trò */}
      <Dialog open={Boolean(pendingAction)} onOpenChange={(open) => !open && setPendingAction(null)}>
        <DialogContent className="max-w-md">
          {pendingAction && (
            <>
              <DialogHeader>
                <DialogTitle className="text-base">
                  Xác nhận đổi {pendingAction.type === "ROLE" ? "vai trò" : "trạng thái"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Tài khoản <strong>{pendingAction.user.email}</strong>:{" "}
                  <span className="font-mono">
                    {pendingAction.type === "ROLE" ? pendingAction.user.role : pendingAction.user.status} →{" "}
                    {pendingAction.nextValue}
                  </span>
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-1.5 text-xs">
                <label className="font-semibold block">Lý do thay đổi *</label>
                <Input
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder="Ghi lý do để lưu vào Audit Log..."
                  className="text-xs"
                />
              </div>
              <DialogFooter>
                <Button variant="outline" size="sm" onClick={() => setPendingAction(null)}>Hủy</Button>
                <Button
                  size="sm"
                  disabled={isUpdatingStatus || isUpdatingRole}
                  onClick={handleConfirmPendingAction}
                >
                  Xác nhận
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal Lịch sử kiểm toán quyền & trạng thái */}
      <Dialog open={Boolean(auditTarget)} onOpenChange={(open) => !open && setAuditTarget(null)}>
        <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-base">
              Lịch sử thay đổi: {auditTarget?.email}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Ghi nhận người thực hiện, giá trị trước/sau và lý do điều chỉnh.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 text-xs">
            {isAuditLoading ? (
              <div className="py-8 flex items-center justify-center gap-2 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                <span>Đang tải lịch sử...</span>
              </div>
            ) : auditLogs.length === 0 ? (
              <p className="py-6 text-center text-muted-foreground">Chưa có lịch sử thay đổi nào được ghi nhận.</p>
            ) : (
              auditLogs.map((log: any) => (
                <div key={log.id} className="p-3 rounded-lg border bg-muted/20 space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline" className="font-mono text-[10px]">{log.action}</Badge>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                  <div className="text-muted-foreground">
                    Thực hiện bởi: <strong className="text-foreground">{log.actor?.email || log.actorId}</strong>
                  </div>
                  {log.reason && <div>Lý do: {log.reason}</div>}
                  {(log.beforeData || log.afterData) && (
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {JSON.stringify(log.beforeData)} → {JSON.stringify(log.afterData)}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAuditTarget(null)}>Đóng</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
