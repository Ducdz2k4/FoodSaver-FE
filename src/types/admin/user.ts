import { PartnerCapability } from "../contract";

export type UserRole = "USER" | "ADMIN" | "SYS_ADMIN";
export type UserStatus = "ACTIVE" | "INACTIVE" | "BANNED";

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  avatar: string | null;
  role: UserRole;
  status: UserStatus;
  address: string | null;
  bio: string | null;
  partnerCapability?: PartnerCapability;
  partnerProfileId?: string | null;
  partnerProfile?: {
    id: string;
    businessName: string;
    verificationStatus: PartnerCapability;
    businessType: string;
    isSuspended?: boolean;
  } | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats?: {
    total: number;
    customersCount: number;
    verifiedPartnersCount: number;
    adminStaffCount: number;
    bannedOrInactiveCount: number;
  };
}

export interface ListUsersQuery {
  page?: number;
  limit?: number;
  search?: string;
  role?: UserRole | "ALL";
  status?: UserStatus | "ALL";
  partnerCapability?: PartnerCapability | "ALL";
}

export interface ListUsersResponse {
  success: boolean;
  message: string;
  data: AdminUser[];
  meta: PaginationMeta;
}

export interface SingleUserResponse {
  success: boolean;
  message: string;
  data: AdminUser;
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  password: string;
  phone?: string;
  role?: UserRole;
  status?: UserStatus;
  address?: string;
  reason?: string;
}

export interface UpdateUserPayload {
  id: string;
  fullName?: string;
  phone?: string;
  address?: string;
  bio?: string;
  avatar?: string;
  role?: UserRole;
  status?: UserStatus;
  reason?: string;
}

export interface UpdateUserStatusPayload {
  id: string;
  status: UserStatus;
  reason?: string;
}

export interface UpdateUserRolePayload {
  id: string;
  role: UserRole;
  reason?: string;
}
