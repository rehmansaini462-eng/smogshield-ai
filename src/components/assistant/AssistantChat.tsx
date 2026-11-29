"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bot,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Wind,
} from "lucide-react";
import { ChatMessage } from "./ChatMessage";
import { ChatInput } from "./ChatInput";
import { SuggestedQuestions } from "./SuggestedQuestions";
import { TypingIndicator } from "./TypingIndicator";
import { StatusBanner } from "@/components/shared/StatusBanner";
import { useOptionalAirQualityContext } from "@/components/shared/AirQualityContext";
import { MAX_HISTORY_MESSAGES } from "@/lib/validation/assistant";
import type {
  AssistantAirQualityContext,
  AssistantResponsePayload,
  ChatMessageItem,
} from "@/types/assistant";

function createMessageId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function AssistantChat() {
  const airQualitySession = useOptionalAirQualityContext();
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const activeLocation = airQualitySession?.selectedLocation;
  const isDefaultLocation = airQualitySession?.isDefaultLocation ?? false;
  const activeAirQuality = airQualitySession?.airQuality ?? null;
  const lastFetchedAt = airQualitySession?.lastFetchedAt ?? null;
  const isContextLoading = airQualitySession?.isLoading ?? false;
  const contextError = airQualitySession?.errorMessage ?? null;
  const refreshContext = airQualitySession?.refresh;

  function buildContextPayload(): AssistantAirQualityContext | undefined {
    if (!activeLocation && !activeAirQuality) {
      return undefined;
    }
    return {
      location: activeLocation
        ? {
            name: activeLocation.name,
            admin1: activeLocation.admin1,
            country: activeLocation.country,
            latitude: activeLocation.latitude,
            longitude: activeLocation.longitude,
          }
        : undefined,
      airQuality: activeAirQuality,
    };
  }

  async function sendMessage(text: string, options?: { isRetry?: boolean }) {
    const trimmed = text.trim();
    if (!trimmed || isSending || isContextLoading) {
      return;
    }

    setErrorMessage(null);
    setLastFailedPrompt(null);

    let historySource = messages;
    if (!options?.isRetry) {
      const userMessage: ChatMessageItem = {
        id: createMessageId(),
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMessage]);
    } else {
      const last = messages[messages.length - 1];
      if (last?.role === "user" && last.content === trimmed) {
        historySource = messages.slice(0, -1);
      }
    }

    const recentHistory = historySource
      .slice(-MAX_HISTORY_MESSAGES)
      .map((item) => ({
        role: item.role,
        content: item.content,
      }));

    setIsSending(true);

    try {
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          history: recentHistory,
          context: buildContextPayload(),
        }),
      });

      const payload = (await response.json()) as Partial<AssistantResponsePayload> & {
        error?: { message?: string };
      };

      if (!response.ok || !payload.reply) {
        setErrorMessage(
          payload.error?.message ??
            "Unable to get a response from SmogShield AI Assistant."
        );
        setLastFailedPrompt(trimmed);
        return;
      }

      const assistantMessage: ChatMessageItem = {
        id: createMessageId(),
        role: "assistant",
        content: payload.reply,
        timestamp: payload.timestamp ?? new Date().toISOString(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    } catch {
      setErrorMessage(
        "Network error while contacting SmogShield AI Assistant."
      );
      setLastFailedPrompt(trimmed);
    } finally {
      setIsSending(false);
    }
  }

  function handleRetry() {
    if (lastFailedPrompt) {
      void sendMessage(lastFailedPrompt, { isRetry: true });
    }
  }

  function handleClear() {
    if (isSending) {
      return;
    }
    setMessages([]);
    setErrorMessage(null);
    setLastFailedPrompt(null);
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 px-4 py-6 sm:px-6 sm:py-8">
      {/* Copilot Header Card */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0b1120]/75 p-5 sm:p-6 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)] sm:flex-row sm:items-center">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-cyan-500/30 bg-gradient-to-br from-cyan-500/20 via-slate-900 to-emerald-500/10 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.18)]">
            <Bot className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">
              SmogShield AI Assistant
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Ask about AQI levels, outdoor activity, masks, and indoor air
              protection grounded in Open-Meteo model-based data.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleClear}
          disabled={isSending || messages.length === 0}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-white/[0.08] bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-300 transition-all duration-200 hover:border-cyan-500/30 hover:bg-slate-800 hover:text-cyan-200 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Clear chat</span>
        </button>
      </section>

      {/* Dynamic Telemetry Context Chip */}
      <section
        aria-label="Air quality context"
        className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-white/[0.06] bg-[#0b1120]/60 px-4 py-2.5 text-xs backdrop-blur-md"
      >
        {activeAirQuality && activeLocation ? (
          <div className="flex flex-wrap items-center gap-2 text-slate-300">
            <MapPin className="h-3.5 w-3.5 text-cyan-400 shrink-0" aria-hidden="true" />
            <span>
              Open-Meteo model-based data for{" "}
              <strong className="font-semibold text-white">
                {activeLocation.name}
                {activeLocation.admin1 ? `, ${activeLocation.admin1}` : ""}
                {activeLocation.country ? `, ${activeLocation.country}` : ""}
              </strong>
            </span>
            {isDefaultLocation ? (
              <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] font-medium text-cyan-300">
                Default location
              </span>
            ) : null}
            <span aria-hidden="true" className="text-slate-600">
              {" "}·{" "}
            </span>
            <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-0.5 font-mono font-medium text-cyan-300 tabular-nums">
              US AQI:{" "}
              {activeAirQuality.usAqi !== null
                ? Math.round(activeAirQuality.usAqi)
                : "Unavailable"}{" "}
              ({activeAirQuality.category.label})
            </span>
            <span aria-hidden="true" className="text-slate-600">
              {" "}·{" "}
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Observation:{" "}
              {activeAirQuality.updatedAt
                ? activeAirQuality.updatedAt.replace("T", " ")
                : "Unavailable"}
              {lastFetchedAt
                ? ` · Fetched: ${lastFetchedAt.toLocaleTimeString()}`
                : ""}
            </span>
          </div>
        ) : isContextLoading && activeLocation ? (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center gap-2 text-slate-400"
          >
            <Wind className="h-3.5 w-3.5 text-cyan-400 animate-pulse" aria-hidden="true" />
            <span>
              Loading current air-quality estimates for {activeLocation.name}
              {activeLocation.admin1 ? `, ${activeLocation.admin1}` : ""}
              {activeLocation.country ? `, ${activeLocation.country}` : ""}...
            </span>
          </div>
        ) : contextError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-2 text-rose-300"
          >
            <AlertTriangle
              className="h-3.5 w-3.5 shrink-0 text-rose-400"
              aria-hidden="true"
            />
            <span>
              {activeLocation
                ? `${activeLocation.name}${activeLocation.admin1 ? `, ${activeLocation.admin1}` : ""}${activeLocation.country ? `, ${activeLocation.country}` : ""}: `
                : ""}
              {contextError}
            </span>
            {refreshContext ? (
              <button
                type="button"
                onClick={refreshContext}
                className="inline-flex items-center gap-1 rounded-md border border-rose-400/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-medium text-rose-100 transition-colors hover:bg-rose-500/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                <span>Retry</span>
              </button>
            ) : null}
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2 text-slate-400">
            <Wind className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>
              No air-quality data loaded. General guidance mode active.
            </span>
            <Link
              href="/"
              className="font-medium text-cyan-400 hover:text-cyan-300 hover:underline"
            >
              Load a city on Dashboard
            </Link>
          </div>
        )}

        <div className="inline-flex items-center gap-1 text-[11px] text-slate-500">
          <ShieldAlert className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span>General information only · Not medical advice</span>
        </div>
      </section>

      {errorMessage ? (
        <StatusBanner
          title="Assistant request failed"
          message={errorMessage}
          onRetry={lastFailedPrompt ? handleRetry : undefined}
        />
      ) : null}

      {/* Chat Conversation Surface */}
      <section
        aria-label="Chat conversation"
        className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0b1120]/65 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.25)]"
      >
        <div
          role="log"
          aria-label="Message history"
          className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6"
        >
          {messages.length === 0 ? (
            <div className="flex h-full flex-col justify-center gap-5 py-6">
              <div className="max-w-lg space-y-1.5">
                <p className="text-base font-semibold text-white">
                  How can SmogShield AI help today?
                </p>
                <p className="text-sm text-slate-400">
                  Choose a suggested question below or type your own question
                  about local smog, health precautions, or indoor air quality.
                </p>
              </div>
              <SuggestedQuestions
                disabled={isSending || isContextLoading}
                onSelect={(question) => void sendMessage(question)}
              />
            </div>
          ) : (
            <>
              {messages.map((msg) => (
                <ChatMessage key={msg.id} message={msg} />
              ))}
              {isSending ? <TypingIndicator /> : null}
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        <ChatInput
          isSending={isSending}
          isContextLoading={isContextLoading}
          onSend={(text) => void sendMessage(text)}
        />
      </section>
    </div>
  );
}
