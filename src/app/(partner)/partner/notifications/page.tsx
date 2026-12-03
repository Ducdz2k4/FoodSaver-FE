"use client";

import React from "react";
import {
  BellRing,
  Send,
  ExternalLink,
  RefreshCw,
  Unlink,
  Copy,
  Volume2,
  VolumeX,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  useGetPartnerTelegramStatusQuery,
  useRegenerateTelegramTokenMutation,
  useTogglePartnerTelegramNotifyMutation,
  useSendPartnerTelegramTestMutation,
  useDisconnectPartnerTelegramMutation,
} from "@/redux/api/telegramApi";
import { useSocket } from "@/context/SocketContext";

export default function PartnerNotificationsPage() {
  const { soundEnabled, toggleSound } = useSocket();
  const {
    data: telegramStatus,
    isLoading,
    refetch: refetchTelegram,
  } = useGetPartnerTelegramStatusQuery();
  const [regenerateTelegramToken, { isLoading: isRegeneratingTg }] = useRegenerateTelegramTokenMutation();
  const [toggleTelegramNotify, { isLoading: isTogglingTg }] = useTogglePartnerTelegramNotifyMutation();
  const [sendTelegramTest, { isLoading: isTestingTg }] = useSendPartnerTelegramTestMutation();
  const [disconnectTelegram, { isLoading: isDisconnectingTg }] = useDisconnectPartnerTelegramMutation();

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-[#00615f] tracking-tight">
          Cài đặt thông báo
        </h1>
        <p className="text-xs sm:text-sm text-stone-500">
          Kết nối kênh nhận thông báo khi có đơn hàng mới cần quán xác nhận và cấu hình chuông báo trên trình duyệt.
        </p>
      </div>

      {/* Card 1: Telegram Bot 1-click & QR */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-extrabold text-stone-900 flex items-center gap-2">
              <BellRing className="size-4 text-[#00615f]" />
              <span>Thông báo đơn mới qua Telegram</span>
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Quét mã QR hoặc bấm kết nối để nhận ping ngay lập tức trên Telegram (chat riêng hoặc Group nhân viên) khi có đơn hàng mới.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-[11px] font-bold ${
              telegramStatus?.connected
                ? "bg-emerald-100 text-emerald-800"
                : "bg-stone-100 text-stone-600"
            }`}
          >
            {telegramStatus?.connected ? "Đã kết nối Telegram" : "Chưa kết nối"}
          </span>
        </div>

        {isLoading && !telegramStatus ? (
          <div className="flex items-center justify-center p-10">
            <Loader2 className="size-5 animate-spin text-[#00615f]" />
          </div>
        ) : telegramStatus?.connected ? (
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="space-y-0.5">
                <div className="font-bold text-emerald-950">
                  {telegramStatus.telegramChatTitle
                    ? `Group: ${telegramStatus.telegramChatTitle}`
                    : telegramStatus.telegramUsername
                    ? `Tài khoản: @${telegramStatus.telegramUsername}`
                    : `Chat ID: ${telegramStatus.telegramChatIdMasked}`}
                </div>
                <div className="text-[11px] text-emerald-800/80">
                  Mã chat: {telegramStatus.telegramChatIdMasked}
                </div>
              </div>

              <label className="inline-flex items-center gap-2 font-bold text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={telegramStatus.notifyEnabled}
                  disabled={isTogglingTg}
                  onChange={async (e) => {
                    try {
                      await toggleTelegramNotify({ enabled: e.target.checked }).unwrap();
                      toast.success(
                        e.target.checked
                          ? "Đã bật nhận thông báo đơn mới qua Telegram."
                          : "Đã tạm tắt thông báo Telegram."
                      );
                    } catch (err: any) {
                      toast.error(err?.data?.message || "Không thể cập nhật cài đặt Telegram.");
                    }
                  }}
                  className="size-4 accent-[#00615f]"
                />
                <span>Bật ping khi có đơn mới</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={isTestingTg}
                onClick={async () => {
                  try {
                    await sendTelegramTest().unwrap();
                    toast.success("Đã gửi tin nhắn kiểm tra đến Telegram của quán!");
                  } catch (err: any) {
                    toast.error(err?.data?.message || "Gửi tin nhắn thử thất bại.");
                  }
                }}
                className="px-4 py-2 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Send className="size-3.5" />
                <span>{isTestingTg ? "Đang gửi..." : "Gửi tin nhắn thử"}</span>
              </button>

              <button
                type="button"
                disabled={isDisconnectingTg}
                onClick={async () => {
                  try {
                    await disconnectTelegram().unwrap();
                    toast.success("Đã ngắt kết nối Telegram.");
                    refetchTelegram();
                  } catch (err: any) {
                    toast.error(err?.data?.message || "Không thể ngắt kết nối.");
                  }
                }}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5 transition disabled:opacity-50"
              >
                <Unlink className="size-3.5" />
                <span>Ngắt kết nối</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {telegramStatus && !telegramStatus.botConfigured && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                Máy chủ chưa cấu hình <code>TELEGRAM_BOT_TOKEN</code> và <code>TELEGRAM_BOT_USERNAME</code>.
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 items-start">
              {telegramStatus?.qrDataUrl && (
                <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 flex flex-col items-center gap-1.5 shrink-0">
                  <img
                    src={telegramStatus.qrDataUrl}
                    alt="QR kết nối Telegram Bot"
                    className="size-36 rounded-xl bg-white p-1.5 border border-stone-200"
                  />
                  <span className="text-[11px] font-bold text-stone-600 text-center">
                    Quét QR bằng điện thoại → Bấm Start
                  </span>
                </div>
              )}

              <div className="flex-1 space-y-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  {telegramStatus?.privateDeepLink ? (
                    <a
                      href={telegramStatus.privateDeepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-[#00615f] hover:bg-[#089184] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>Kết nối Telegram (1-click)</span>
                    </a>
                  ) : null}

                  {telegramStatus?.groupDeepLink ? (
                    <a
                      href={telegramStatus.groupDeepLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#00615f] border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition"
                    >
                      <ExternalLink className="size-3.5" />
                      <span>Thêm vào Group nhân viên</span>
                    </a>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => refetchTelegram()}
                    className="px-3.5 py-2.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-700 text-xs font-bold inline-flex items-center gap-1.5 transition"
                  >
                    <RefreshCw className="size-3.5" />
                    <span>Kiểm tra kết nối</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRegeneratingTg}
                    onClick={async () => {
                      try {
                        await regenerateTelegramToken().unwrap();
                        toast.success("Đã tạo mã QR & liên kết mới.");
                      } catch (err: any) {
                        toast.error(err?.data?.message || "Không thể tạo lại liên kết.");
                      }
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-stone-50 text-stone-600 border border-stone-200 text-xs font-bold transition disabled:opacity-50"
                  >
                    Tạo lại QR / link
                  </button>
                </div>

                {telegramStatus?.connectToken && (
                  <div className="p-3 rounded-2xl bg-stone-50 border border-stone-200 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                    <span>
                      Hoặc gửi lệnh tới Bot{" "}
                      {telegramStatus.botUsername ? <strong>@{telegramStatus.botUsername}</strong> : null}:{" "}
                      <code className="px-2 py-0.5 rounded bg-white border border-stone-200 font-mono text-stone-900">
                        /start {telegramStatus.connectToken}
                      </code>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(`/start ${telegramStatus.connectToken}`);
                        toast.success("Đã sao chép lệnh /start");
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#00615f] hover:underline"
                    >
                      <Copy className="size-3" /> Sao chép
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Card 2: Chuông báo đơn mới trên trình duyệt */}
      <div className="bg-white rounded-3xl p-6 border border-stone-200/90 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-2xl bg-emerald-50 text-[#00615f] flex items-center justify-center shrink-0">
            {soundEnabled ? <Volume2 className="size-5" /> : <VolumeX className="size-5 text-stone-400" />}
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-stone-900">
              Âm thanh chuông báo đơn mới trên trình duyệt
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Phát chuông khi tab Partner Center đang mở và có đơn hàng mới qua Socket.IO.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleSound}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition shrink-0 ${
            soundEnabled
              ? "bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
              : "bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200"
          }`}
        >
          {soundEnabled ? "Đang bật chuông" : "Đang tắt chuông"}
        </button>
      </div>
    </div>
  );
}
