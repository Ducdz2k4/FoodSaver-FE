"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Plus, MessageSquare, Trash2, Loader2, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "../ChatContext";
import { formatSessionTime } from "../lib/chatUtils";

interface ChatSessionListProps {
  onSelectSession?: () => void;
  compact?: boolean;
}

export function ChatSessionList({ onSelectSession, compact = false }: ChatSessionListProps) {
  const { isAuthenticated } = useAuth();
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const showAuthenticated = mounted && isAuthenticated;
  const {
    sessionId,
    sessions,
    isSessionsLoading,
    isTyping,
    switchSession,
    createNewSession,
    deleteSessionById,
  } = useChat();

  const handleSelect = async (id: string) => {
    await switchSession(id);
    if (onSelectSession) onSelectSession();
  };

  const handleNew = async () => {
    await createNewSession();
    if (onSelectSession) onSelectSession();
  };

  const handleDelete = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    deleteSessionById(id);
  };

  return (
    <div className="rounded-2xl bg-white border border-stone-200 shadow-2xs p-3.5 sm:p-4 space-y-3">
      <div className="flex items-center justify-between pb-2.5 border-b border-stone-100">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
          <Clock className="size-3.5 text-[#00615f]" />
          <span>Lịch sử trò chuyện</span>
        </div>
        {showAuthenticated ? (
          <Button
            size="xs"
            variant="outline"
            onClick={handleNew}
            disabled={isTyping}
            className="h-7 px-2.5 rounded-lg text-xs font-semibold gap-1 border-[#00615f]/30 text-[#00615f] hover:bg-[#00615f]/5 cursor-pointer"
          >
            <Plus className="size-3.5" />
            <span>Chat mới</span>
          </Button>
        ) : (
          <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-stone-100 text-stone-600">
            Chế độ Khách
          </span>
        )}
      </div>

      {!showAuthenticated ? (
        <div className="p-3.5 rounded-xl bg-[#f9f3f0]/70 border border-stone-200/80 text-center space-y-2.5">
          <div className="size-8 rounded-full bg-white border border-stone-200 text-[#00615f] flex items-center justify-center mx-auto">
            <User className="size-4" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-stone-800">Phiên trò chuyện tạm thời</p>
            <p className="text-[11px] text-stone-600 leading-relaxed">
              Đăng nhập để lưu lịch sử trò chuyện và đồng bộ thực đơn vào Lịch ăn cá nhân.
            </p>
          </div>
          <Button
            asChild
            size="xs"
            className="w-full bg-[#00615f] hover:bg-[#004e4c] text-white text-xs font-semibold rounded-lg h-8 cursor-pointer"
          >
            <Link href="/login?redirect=/meal-planner/chat">Đăng nhập tài khoản</Link>
          </Button>
        </div>
      ) : (
        <div className={`space-y-1.5 ${compact ? "max-h-60" : "max-h-[210px]"} overflow-y-auto pr-1`}>
          {isSessionsLoading ? (
            <div className="flex items-center justify-center py-6 text-xs text-stone-400 gap-2">
              <Loader2 className="size-3.5 animate-spin text-[#00615f]" />
              <span>Đang tải...</span>
            </div>
          ) : sessions.length === 0 ? (
            <div className="text-center py-4 text-xs text-stone-400">
              Chưa có cuộc trò chuyện nào
            </div>
          ) : (
            sessions.map((sess) => {
              const isActive = sess.id === sessionId;
              return (
                <div
                  key={sess.id}
                  onClick={() => handleSelect(sess.id)}
                  className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer border ${
                    isActive
                      ? "bg-[#00615f]/6 border-[#00615f]/35 text-[#00615f] font-semibold"
                      : "bg-white hover:bg-stone-50 border-stone-200/70 text-stone-700"
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <MessageSquare
                      className={`size-3.5 shrink-0 ${
                        isActive ? "text-[#00615f]" : "text-stone-400 group-hover:text-stone-600"
                      }`}
                    />
                    <div className="min-w-0">
                      <p className="text-xs truncate leading-snug">
                        {sess.title || "Cuộc trò chuyện mới"}
                      </p>
                      <p className="text-[10px] text-stone-400 font-normal">
                        {formatSessionTime(sess.updatedAt || sess.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isActive && <span className="size-1.5 rounded-full bg-[#00615f]" />}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, sess.id)}
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-md hover:bg-rose-50 hover:text-rose-600 text-stone-400 transition cursor-pointer"
                      title="Xóa cuộc trò chuyện"
                    >
                      <Trash2 className="size-3" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
