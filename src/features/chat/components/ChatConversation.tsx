"use client";

import React, { useRef, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  UtensilsCrossed,
  User,
  ArrowDown,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  Wrench,
  Cpu,
  MessageSquareText,
} from "lucide-react";
import { Streamdown } from "streamdown";
import { useChat } from "../ChatContext";
import type { AgentStep } from "../types";
import { ChatRichCard } from "./ChatRichCard";

function AgentActivityPanel({
  steps,
  isStreaming,
}: {
  steps: AgentStep[];
  isStreaming: boolean;
}) {
  const [manualToggle, setManualToggle] = useState<boolean | null>(null);
  const effectiveSteps: AgentStep[] =
    steps.length > 0
      ? steps
      : isStreaming
        ? [
            {
              id: "init-thinking",
              phase: "thinking",
              label: "Đang đọc ngữ cảnh và chuẩn bị công cụ",
              status: "running",
            },
          ]
        : [];

  if (effectiveSteps.length === 0) return null;

  const isExpanded = manualToggle !== null ? manualToggle : isStreaming;
  const activeStep =
    [...effectiveSteps].reverse().find((s) => s.status === "running") ||
    effectiveSteps[effectiveSteps.length - 1];
  const toolCount = effectiveSteps.filter((s) => s.phase === "tool_call").length;

  const phaseBadge = (phase: string) => {
    if (phase === "tool_call") return { text: "Công cụ", Icon: Wrench };
    if (phase === "streaming") return { text: "Phản hồi", Icon: MessageSquareText };
    return { text: "Phân tích", Icon: Cpu };
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-white/95 overflow-hidden text-xs shadow-2xs">
      <button
        type="button"
        onClick={() => setManualToggle((prev) => !(prev !== null ? prev : isStreaming))}
        className="w-full px-3 py-2 flex items-center justify-between gap-2 hover:bg-stone-50/90 transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-2 min-w-0">
          {isStreaming ? (
            <Loader2 className="size-3.5 animate-spin text-[#00615f] shrink-0" />
          ) : (
            <CheckCircle2 className="size-3.5 text-[#00615f] shrink-0" />
          )}
          <span className="font-semibold text-stone-800 truncate">
            {isStreaming
              ? activeStep.label
              : toolCount > 0
                ? `Đã xử lý ${effectiveSteps.length} bước (${toolCount} công cụ hệ thống)`
                : `Đã xử lý ${effectiveSteps.length} bước`}
          </span>
          {activeStep.detail && isStreaming && (
            <span className="hidden sm:inline text-[11px] text-stone-500 truncate">
              · {activeStep.detail}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0 text-[11px] text-stone-500">
          <span>{isExpanded ? "Thu gọn" : "Chi tiết"}</span>
          <ChevronDown
            className={`size-3.5 transition-transform duration-150 ${
              isExpanded ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {isExpanded && (
        <div className="px-3 pb-2.5 pt-1 border-t border-stone-100 space-y-1.5 bg-stone-50/40">
          {effectiveSteps.map((step) => {
            const { text: phaseText, Icon: PhaseIcon } = phaseBadge(step.phase);
            return (
              <div
                key={step.id}
                className="flex items-start justify-between gap-2 text-[11px] leading-snug"
              >
                <div className="flex items-start gap-2 min-w-0">
                  {step.status === "running" ? (
                    <Loader2 className="size-3.5 animate-spin text-[#00615f] shrink-0 mt-0.5" />
                  ) : step.status === "error" ? (
                    <AlertCircle className="size-3.5 text-rose-500 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="size-3.5 text-[#00615f] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <span className="font-medium text-stone-800">{step.label}</span>
                    {step.detail && (
                      <span className="text-stone-500 ml-1.5">· {step.detail}</span>
                    )}
                  </div>
                </div>

                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white border border-stone-200/80 text-[10px] font-medium text-stone-600 shrink-0">
                  <PhaseIcon className="size-2.5 text-[#00615f]" />
                  <span>{phaseText}</span>
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface ChatConversationProps {
  compact?: boolean;
}

export function ChatConversation({ compact = false }: ChatConversationProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { messages, isTyping, sendMessage } = useChat();

  const containerRef = useRef<HTMLDivElement>(null);
  const isUserScrolledUpRef = useRef(false);
  const [showScrollBottomBtn, setShowScrollBottomBtn] = useState(false);

  // Auto-scroll logic
  const handleScroll = () => {
    const container = containerRef.current;
    if (!container) return;
    const { scrollTop, scrollHeight, clientHeight } = container;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    const isUp = distanceFromBottom > 60;
    isUserScrolledUpRef.current = isUp;
    setShowScrollBottomBtn(isUp);
  };

  const scrollToBottom = (smooth = true) => {
    const container = containerRef.current;
    if (!container) return;
    isUserScrolledUpRef.current = false;
    setShowScrollBottomBtn(false);
    if (smooth) {
      container.scrollTo({
        top: container.scrollHeight,
        behavior: "smooth",
      });
    } else {
      container.scrollTop = container.scrollHeight;
    }
  };

  useEffect(() => {
    if (!isUserScrolledUpRef.current) {
      const container = containerRef.current;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    }
  }, [messages]);

  const handleSuggestionClick = (sug: string) => {
    if (sug === "Đăng nhập ngay") {
      const returnUrl = pathname || "/meal-planner/chat";
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
    } else {
      sendMessage(sug);
    }
  };

  return (
    <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col bg-[#fafaf9]">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className={`flex-1 overflow-y-auto ${compact ? "p-3 sm:p-4 space-y-3" : "p-4 sm:p-6 space-y-5"}`}
      >
        {messages.map((msg, index) => {
          const isLastAssistant = msg.role === "assistant" && index === messages.length - 1;
          const isCurrentlyStreaming = isTyping && isLastAssistant;
          const isWaitingFirstToken = isCurrentlyStreaming && !msg.content.trim();

          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 sm:gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
            >
              <div
                className={`shrink-0 ${compact ? "size-7 rounded-lg" : "size-8 rounded-lg"} flex items-center justify-center ${
                  msg.role === "assistant"
                    ? "bg-[#00615f] text-white"
                    : "bg-stone-800 text-white"
                }`}
              >
                {msg.role === "assistant" ? (
                  <UtensilsCrossed className={compact ? "size-3.5" : "size-4"} />
                ) : (
                  <User className={compact ? "size-3.5" : "size-4"} />
                )}
              </div>

              <div
                className={`${
                  msg.role === "assistant"
                    ? compact
                      ? "max-w-[90%] w-full"
                      : "max-w-[88%] sm:max-w-[85%] w-full"
                    : compact
                      ? "max-w-[85%]"
                      : "max-w-[78%] sm:max-w-[70%]"
                } space-y-2.5`}
              >
                {/* Harness Agent Status Timeline (single-avatar turn) */}
                {msg.role === "assistant" &&
                  (isCurrentlyStreaming || (msg.agentSteps && msg.agentSteps.length > 0)) && (
                    <AgentActivityPanel
                      steps={msg.agentSteps || []}
                      isStreaming={isCurrentlyStreaming}
                    />
                  )}

                {/* Bubble text (only shown once content exists so no empty bubble or duplicate avatar renders) */}
                {!isWaitingFirstToken && (
                  <div
                    className={`rounded-2xl ${compact ? "px-3.5 py-2.5 text-xs" : "px-4 py-3 text-xs sm:text-sm"} ${
                      msg.role === "assistant"
                        ? "bg-white border border-stone-200 text-stone-800 shadow-2xs"
                        : "bg-[#00615f] text-white shadow-2xs"
                    }`}
                  >
                    {msg.role === "assistant" ? (
                      <div className="leading-relaxed streamdown-wrapper">
                        <Streamdown mode={isCurrentlyStreaming ? "streaming" : "static"}>
                          {msg.content}
                        </Streamdown>
                      </div>
                    ) : (
                      <div className="leading-relaxed whitespace-pre-wrap">{msg.content}</div>
                    )}

                    <p
                      suppressHydrationWarning
                      className={`text-[10px] mt-1.5 text-right ${
                        msg.role === "assistant" ? "text-stone-400" : "text-white/75"
                      }`}
                    >
                      {msg.timestamp instanceof Date && !isNaN(msg.timestamp.getTime())
                        ? msg.timestamp.toLocaleTimeString("vi-VN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : ""}
                    </p>
                  </div>
                )}

                {/* Embedded Rich Card */}
                {msg.richCards && (
                  <div className="space-y-2">
                    <ChatRichCard
                      card={msg.richCards}
                      compact={compact}
                      onSendPrompt={sendMessage}
                    />
                  </div>
                )}

                {/* Quick Suggestion Pills */}
                {!isCurrentlyStreaming && msg.quickSuggestions && msg.quickSuggestions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {msg.quickSuggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSuggestionClick(sug)}
                        className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#00615f] hover:text-white border border-stone-200 hover:border-[#00615f] text-stone-700 text-xs font-medium transition-colors cursor-pointer"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Scroll to Bottom Button */}
      {showScrollBottomBtn && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white text-[#00615f] border border-stone-200 shadow-md hover:bg-stone-50 text-xs font-semibold cursor-pointer transition"
        >
          <ArrowDown className="size-3.5 text-[#00615f]" />
          <span>Xuống cuối</span>
        </button>
      )}
    </div>
  );
}
