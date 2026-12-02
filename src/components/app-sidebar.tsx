"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";

import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import { useAuth } from "@/context/AuthContext";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import {
  LayoutDashboardIcon,
  UsersIcon,
  Settings2Icon,
  ShieldCheckIcon,
  GlobeIcon,
  ActivityIcon,
  UtensilsCrossed,
  BarChart3,
  ShieldAlert,
  CreditCard,
  Landmark,
} from "lucide-react";

const data = {
  navMain: [
    {
      title: "Bảng điều khiển",
      url: "/admin",
      icon: <LayoutDashboardIcon />,
    },
    {
      title: "Duyệt đối tác F&B",
      url: "/admin/partners/pending",
      icon: <ShieldCheckIcon />,
    },
    {
      title: "Quản lý đối tác",
      url: "/admin/partners",
      icon: <UsersIcon />,
    },
    {
      title: "Duyệt rút tiền F&B",
      url: "/admin/payouts",
      icon: <CreditCard />,
    },
    {
      title: "Đối soát xGate BIDV",
      url: "/admin/transactions",
      icon: <Landmark />,
    },
    {
      title: "Kiểm duyệt món ăn",
      url: "/admin/listings",
      icon: <UtensilsCrossed />,
    },
    {
      title: "Sự cố ATTP",
      url: "/admin/safety-reports",
      icon: <ShieldAlert />,
    },
    {
      title: "Quản lý người dùng",
      url: "/admin/users",
      icon: <UsersIcon />,
    },
    {
      title: "Báo cáo phát triển (ESG)",
      url: "/admin/reports",
      icon: <BarChart3 />,
    },
    {
      title: "Đối soát & A/B/C",
      url: "/admin/discovery-analytics",
      icon: <Landmark />,
    },
    {
      title: "Giám sát hệ thống",
      url: "/admin/health",
      icon: <ActivityIcon />,
    },
  ],
  documents: [
    {
      name: "Trang chủ FoodSaver",
      url: "/",
      icon: <GlobeIcon />,
    },
  ],
  navSecondary: [
    {
      title: "Cài đặt hệ thống",
      url: "/admin/settings",
      icon: <Settings2Icon />,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { user } = useAuth();
  const currentUser = {
    name: user?.full_name || "Admin FoodSaver",
    email: user?.email || "admin@foodsaver.vn",
    avatar: user?.avatar_url || "",
  };

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:p-1.5!"
            >
              <Link href="/admin">
                <div className="relative size-6 rounded-md overflow-hidden bg-white shrink-0 border border-primary/20">
                  <Image
                    src="/images/logoFS.png"
                    alt="FoodSaver Logo"
                    fill
                    sizes="24px"
                    className="object-cover"
                  />
                </div>
                <span className="text-base font-bold tracking-tight">FoodSaver Admin</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={currentUser} />
      </SidebarFooter>
    </Sidebar>
  );
}
