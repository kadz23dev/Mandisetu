"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAppContext } from "@/lib/i18n/LocaleContext";
import { LANGUAGES } from "@/lib/i18n/translations";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike | undefined;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike | undefined;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition(speechLang: string) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SpeechRecognitionLike | null>(null);

  useEffect(() => {
    setSupported(getSpeechRecognitionCtor() !== null);
    return () => {
      try {
        recRef.current?.stop();
      } catch {
        // ignore
      }
    };
  }, []);

  const start = useCallback(
    (onFinalText?: (text: string) => void) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError("UNSUPPORTED");
        return;
      }
      setError(null);
      setTranscript("");
      const rec = new Ctor();
      rec.lang = speechLang;
      rec.continuous = false;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let combined = "";
        let hasFinal = false;
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const res = event.results[i];
          const text = res?.[0]?.transcript ?? "";
          combined += text;
          if (res?.isFinal) hasFinal = true;
        }
        const cleaned = combined.trim();
        setTranscript(cleaned);
        if (hasFinal && cleaned && onFinalText) {
          onFinalText(cleaned);
        }
      };

      rec.onerror = (event) => {
        setError(event.error || "speech_error");
        setListening(false);
      };

      rec.onend = () => {
        setListening(false);
      };

      recRef.current = rec;
      try {
        rec.start();
        setListening(true);
      } catch {
        setListening(false);
        setError("START_FAILED");
      }
    },
    [speechLang]
  );

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  }, []);

  return { supported, listening, transcript, error, start, stop };
}

export function VoiceMicButton({
  onTranscript,
  ariaLabel,
  className = "",
}: {
  onTranscript: (text: string) => void;
  ariaLabel?: string;
  className?: string;
}) {
  const { langMeta, t } = useAppContext();
  const { supported, listening, error, start, stop } = useSpeechRecognition(
    langMeta.speechLang
  );

  const handleToggle = () => {
    if (listening) {
      stop();
    } else {
      start(onTranscript);
    }
  };

  const visibleLabel = listening ? t.forms.listening : t.forms.tapToSpeak;

  return (
    <div className="inline-flex items-center gap-1.5">
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={listening}
        title={
          supported
            ? ariaLabel
              ? `${visibleLabel}: ${ariaLabel}`
              : t.forms.voiceTip
            : t.forms.voiceUnsupported
        }
        className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E20] ${
          listening
            ? "border-amber-600 bg-amber-50 text-amber-900 animate-pulse"
            : "border-[#D8D3C4] bg-[#FAF8F3] text-[#1B5E20] hover:bg-[#EBF3EB]"
        } ${className}`}
      >
        {listening ? <MicOff className="h-4 w-4" aria-hidden="true" /> : <Mic className="h-4 w-4" aria-hidden="true" />}
        <span className="sr-only sm:not-sr-only">
          {visibleLabel}
        </span>
      </button>
      {error === "UNSUPPORTED" && (
        <span className="text-xs text-amber-800" role="status">
          {t.forms.voiceUnsupported}
        </span>
      )}
    </div>
  );
}

export function SpeakAloudButton({ text }: { text: string }) {
  const { langMeta, t } = useAppContext();
  const [speaking, setSpeaking] = useState(false);

  const toggleSpeak = () => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = langMeta.speechLang;
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  return (
    <button
      type="button"
      onClick={toggleSpeak}
      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#D8D3C4] bg-white px-3.5 py-2 text-sm font-medium text-[#1B5E20] hover:bg-[#EBF3EB] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E20]"
    >
      {speaking ? (
        <VolumeX className="h-4 w-4" aria-hidden="true" />
      ) : (
        <Volume2 className="h-4 w-4" aria-hidden="true" />
      )}
      <span>{speaking ? t.advisorCard.stopReading : t.advisorCard.readAloud}</span>
    </button>
  );
}

/**
 * Deterministic multilingual voice query parser for farmer spoken commands.
 * Extracts commodity, numeric quantity, and destination route.
 */
export function parseFarmerVoiceCommand(text: string): {
  commodityId?: string;
  quantity?: number;
  route?: string;
} {
  const lower = text.toLowerCase();
  let commodityId: string | undefined;
  if (/onion|कांदा|प्याज|kanda|pyaj/.test(lower)) commodityId = "onion";
  else if (/soy|सोयाबीन/.test(lower)) commodityId = "soybean";
  else if (/turmeric|हळद|हल्दी|halad|haldi/.test(lower)) commodityId = "turmeric";
  else if (/tomato|टोमॅटो|टमाटर/.test(lower)) commodityId = "tomato";
  else if (/pomegranate|डाळिंब|अनार/.test(lower)) commodityId = "pomegranate";
  else if (/wheat|गहू|गेहूँ/.test(lower)) commodityId = "wheat";

  const numMatch = text.match(/(\d+(?:\.\d+)?)/);
  const quantity = numMatch ? Number(numMatch[1]) : undefined;

  let route = "/netback";
  if (/fpo|lot|सामूहिक|लॉट|collective/.test(lower)) route = "/fpo";
  else if (/buyer|खरेदीदार|खरीदार|offer/.test(lower)) route = "/buyers";
  else if (/order|व्यवहार|सौदे|settlement/.test(lower)) route = "/orders";
  else if (/market|बाजार|मंडी|price|भाव/.test(lower)) route = "/markets";
  else if (/advisor|सल्लागार|सलाह|ai/.test(lower)) route = "/advisor";

  return { commodityId, quantity, route };
}

export function VoiceCommandModal() {
  const { voiceModalOpen, setVoiceModalOpen, langMeta, t } = useAppContext();
  const [voiceLang, setVoiceLang] = useState(langMeta.speechLang);
  const [manualText, setManualText] = useState("");
  const { supported, listening, transcript, error, start, stop } =
    useSpeechRecognition(voiceLang);
  const router = useRouter();

  useEffect(() => {
    setVoiceLang(langMeta.speechLang);
  }, [langMeta.speechLang]);

  useEffect(() => {
    if (!voiceModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVoiceModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [voiceModalOpen, setVoiceModalOpen]);

  if (!voiceModalOpen) return null;

  const activeText = transcript || manualText;

  const handleApplyVoiceCommand = (spoken: string) => {
    const parsed = parseFarmerVoiceCommand(spoken);
    const params = new URLSearchParams();
    if (parsed.commodityId) params.set("commodity", parsed.commodityId);
    if (parsed.quantity && parsed.quantity > 0) {
      params.set("qty", String(parsed.quantity));
    }
    const target = parsed.route ?? "/netback";
    const qs = params.toString();
    setVoiceModalOpen(false);
    router.push(qs ? `${target}?${qs}` : target);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[#E2DDD0] bg-[#FAF8F3] p-6 shadow-xl">
        <div className="flex items-center justify-between gap-3">
          <h2
            id="voice-modal-title"
            className="text-xl font-bold text-[#153F18]"
          >
            {t.support.speakBtn} — MandiSetu Voice
          </h2>
          <button
            type="button"
            onClick={() => setVoiceModalOpen(false)}
            aria-label={t.forms.cancel}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[#D8D3C4] bg-white text-[#2F3B2F] hover:bg-neutral-100"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <p className="mt-2 text-sm text-[#4A554A]">{t.support.desc}</p>

        <div className="mt-4">
          <label
            htmlFor="voice-lang-select"
            className="block text-sm font-medium text-[#2F3B2F]"
          >
            Voice Recognition Language
          </label>
          <select
            id="voice-lang-select"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value)}
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm text-[#1F2A1F]"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.speechLang}>
                {l.nativeName} ({l.englishName}) — {l.speechLang}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-5 flex flex-col items-center gap-3 rounded-2xl border border-[#DFD9C8] bg-white p-5">
          <button
            type="button"
            onClick={() => (listening ? stop() : start((text) => setManualText(text)))}
            className={`inline-flex h-16 w-16 items-center justify-center rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B5E20] ${
              listening
                ? "bg-amber-600 text-white ring-4 ring-amber-200"
                : "bg-[#1B5E20] text-white hover:bg-[#144718]"
            }`}
            aria-label={listening ? t.forms.listening : t.forms.tapToSpeak}
          >
            {listening ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
          </button>
          <p className="text-sm font-medium text-[#153F18]" aria-live="polite">
            {listening
              ? t.forms.listening
              : supported
                ? t.forms.voiceTip
                : t.forms.voiceUnsupported}
          </p>
          {error && error !== "UNSUPPORTED" && (
            <p className="text-xs text-amber-800" role="status">
              Mic status: {error}
            </p>
          )}
        </div>

        <div className="mt-4">
          <label
            htmlFor="voice-command-text"
            className="block text-sm font-medium text-[#2F3B2F]"
          >
            Recognized / Typed Command (e.g. &quot;कांदा 12 क्विंटल&quot; or &quot;FPO lot&quot;)
          </label>
          <input
            id="voice-command-text"
            type="text"
            value={activeText}
            onChange={(e) => setManualText(e.target.value)}
            placeholder="कांदा 12 क्विंटल / onion 12 quintal"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#D8D3C4] bg-white px-3 text-sm text-[#1F2A1F]"
          />
        </div>

        <div className="mt-4 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setVoiceModalOpen(false)}
            className="min-h-[44px] rounded-xl border border-[#D8D3C4] bg-white px-4 text-sm font-medium text-[#2F3B2F]"
          >
            {t.forms.cancel}
          </button>
          <button
            type="button"
            disabled={!activeText.trim()}
            onClick={() => handleApplyVoiceCommand(activeText)}
            className="min-h-[44px] rounded-xl bg-[#1B5E20] px-5 text-sm font-semibold text-white hover:bg-[#144718] disabled:opacity-50"
          >
            {t.forms.calculateNetback}
          </button>
        </div>
      </div>
    </div>
  );
}
