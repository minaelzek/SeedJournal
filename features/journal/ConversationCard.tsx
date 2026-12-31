"use client";

import { FlowerLotusIcon, MicrophoneIcon, XIcon } from "@phosphor-icons/react";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  CRISIS_SUPPORT,
  detectsDistress,
} from "@/features/reflection";
import type { JournalMood, PromptCategory } from "@/lib/contracts";
import { MoodCheckIn } from "./MoodCheckIn";
import { JOURNAL_MOOD_LABELS } from "./mood";
import type { RitualState } from "./ritual-machine";
import type { SaveState } from "./types";
import {
  createVoiceCapture,
  joinVoiceText,
  speechRecognitionSupported,
  voiceErrorCopy,
  type VoiceCapture,
  type VoiceCaptureErrorCode,
  type VoiceTranscript,
} from "./voiceCapture";

type VoiceField = "body" | "follow-up" | "second";

const CATEGORY_CHIPS: ReadonlyArray<{
  value: PromptCategory;
  label: string;
}> = [
  { value: "moment", label: "Moment" },
  { value: "feeling", label: "Feeling" },
  { value: "relationship", label: "Relationship" },
  { value: "decision", label: "Decision" },
  { value: "change", label: "Change" },
  { value: "gratitude", label: "Gratitude" },
  { value: "open", label: "Open" },
];

function subscribeSpeechSupport() {
  return () => undefined;
}

function speechSupportOnServer() {
  return false;
}

const FIELD_LIMIT: Record<VoiceField, number> = {
  body: 200_000,
  "follow-up": 60_000,
  second: 60_000,
};

function SaveStatus({ label }: { label: string }) {
  return (
    <p className="sj-converse__save" role="status" aria-live="polite">
      <span className="sj-converse__save-line">{label}</span>
    </p>
  );
}

function continueHint(): string {
  if (typeof navigator !== "undefined" && /Mac|iPhone|iPad/u.test(navigator.platform)) {
    return "⌘↵ to continue";
  }
  return "Ctrl+Enter to continue";
}

function isContinueChord(event: KeyboardEvent<HTMLElement>): boolean {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}

export function CrisisSupportCard() {
  return (
    <aside className="sj-crisis" aria-label="Crisis support">
      <p>
        If you need someone now, you can reach a person who will listen.
        There is no judgment here.
      </p>
      <p>
        In the US and Canada,{" "}
        <a href={CRISIS_SUPPORT.lifelineTel}>call 988</a>
        {" or "}
        <a href={CRISIS_SUPPORT.lifelineSms}>text 988</a>
        {" "}
        ({CRISIS_SUPPORT.lifelineLabel}).
      </p>
      <p>
        Elsewhere,{" "}
        <a
          href={CRISIS_SUPPORT.internationalUrl}
          rel="noreferrer"
          target="_blank"
        >
          {CRISIS_SUPPORT.internationalLabel}
        </a>{" "}
        lists local helplines.
      </p>
    </aside>
  );
}

export interface ConversationCardProps {
  state: RitualState;
  saveState: SaveState;
  isCompleting: boolean;
  completionError?: string;
  onClose: () => void;
  onBody: (body: string) => void;
  onFollowUp: (response: string) => void;
  onSecondFollowUp: (response: string) => void;
  onBlur: () => void;
  onInsight: (seedInsight: string) => void;
  onCategory?: (category: PromptCategory) => void;
  onTags?: (tags: string[]) => void;
  onMood?: (mood: JournalMood | undefined) => void;
  onReturnBud?: (scheduled: boolean) => void;
  resumed?: boolean;
  onFresh?: () => void;
  onSkip: () => void;
  /** Commit the page so the seed can answer. Does not grow the tree. */
  onSend: () => void;
  onLeave: () => void;
  onRetrySave?: () => void;
}

export function ConversationCard({
  state,
  saveState,
  isCompleting,
  completionError,
  onClose,
  onBody,
  onFollowUp,
  onSecondFollowUp,
  onBlur,
  onInsight,
  onCategory,
  onTags,
  onMood,
  onReturnBud,
  resumed = false,
  onFresh,
  onSkip,
  onSend,
  onLeave,
  onRetrySave,
}: ConversationCardProps) {
  const canSpeak = useSyncExternalStore(
    subscribeSpeechSupport,
    speechRecognitionSupported,
    speechSupportOnServer,
  );
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const [tagDraft, setTagDraft] = useState("");
  const [detailsOpen, setDetailsOpen] = useState(false);
  const activeField: VoiceField =
    state.stage === "second-reflection-offered"
      ? "second"
      : state.stage === "reflection-offered"
        ? "follow-up"
        : "body";
  const [focusChoice, setFocusChoice] = useState<{
    stage: RitualState["stage"];
    field: VoiceField;
  } | null>(null);
  const focused =
    focusChoice?.stage === state.stage ? focusChoice.field : activeField;
  const captureRef = useRef<VoiceCapture | null>(null);
  const anchorRef = useRef("");
  const fieldRef = useRef<VoiceField>("body");
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const leaveRef = useRef<HTMLButtonElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  const question =
    state.stage === "second-reflection-offered"
      ? state.entry.secondFollowUp
      : state.stage === "reflection-offered"
        ? state.entry.followUp
        : undefined;
  const hasBody = state.entry.body.trim().length > 0;
  const answer = question?.response ?? "";
  const asks = Boolean(question?.renderedText.includes("?"));
  const showSkip = asks && answer.trim().length === 0;
  const showOpening = state.entry.kind === "revisit";
  const receiving = state.stage === "nurtured" || isCompleting;
  const awaitingSeed = !question && !receiving;
  const quietReply = Boolean(question && !asks && !receiving && hasBody);
  const returnBudWaiting = state.entry.returnBud?.state === "waiting";
  const showReturnBud = Boolean(onReturnBud) && hasBody && !awaitingSeed;
  const showCrisis =
    detectsDistress(state.entry.body) ||
    detectsDistress(state.entry.followUp?.response ?? "") ||
    detectsDistress(state.entry.secondFollowUp?.response ?? "") ||
    Boolean(question?.id.includes("distress")) ||
    Boolean(question?.renderedText.includes("988"));

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const dialog = document.querySelector('[role="dialog"]');
      if (dialog instanceof HTMLElement) {
        const style = window.getComputedStyle(dialog);
        if (style.display !== "none" && style.visibility !== "hidden") return;
      }
      event.preventDefault();
      captureRef.current?.stop();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    return () => captureRef.current?.stop();
  }, []);

  useEffect(() => {
    const view = window.visualViewport;
    const card = cardRef.current;
    if (!view || !card) return;

    const apply = () => {
      const layoutHeight = window.innerHeight;
      const overlap = Math.max(0, Math.round(layoutHeight - view.offsetTop - view.height));
      const keyboardOpen = view.height > 0 && view.height < layoutHeight && overlap >= 80;
      if (!keyboardOpen) {
        card.style.removeProperty("--sj-converse-lift");
        card.style.removeProperty("--sj-converse-above");
        delete card.dataset.keyboard;
        return;
      }
      card.style.setProperty("--sj-converse-lift", `${overlap}px`);
      card.style.setProperty("--sj-converse-above", `${Math.round(view.height)}px`);
      card.dataset.keyboard = "open";
    };

    apply();
    view.addEventListener("resize", apply);
    view.addEventListener("scroll", apply);
    return () => {
      view.removeEventListener("resize", apply);
      view.removeEventListener("scroll", apply);
      card.style.removeProperty("--sj-converse-lift");
      card.style.removeProperty("--sj-converse-above");
      delete card.dataset.keyboard;
    };
  }, []);

  const stopVoice = () => {
    captureRef.current?.stop();
    captureRef.current = null;
    setListening(false);
  };

  const publish = (field: VoiceField, value: string) => {
    if (field === "body") onBody(value);
    else if (field === "follow-up") onFollowUp(value);
    else onSecondFollowUp(value);
  };

  const fieldValue = (field: VoiceField) => {
    if (field === "body") return state.entry.body;
    if (field === "follow-up") return state.entry.followUp?.response ?? "";
    return state.entry.secondFollowUp?.response ?? "";
  };

  const startVoice = (field: VoiceField) => {
    if (!canSpeak || receiving) return;
    stopVoice();
    anchorRef.current = fieldValue(field);
    fieldRef.current = field;
    setVoiceNote("");
    const capture = createVoiceCapture({
      ontranscript: (update: VoiceTranscript) => {
        const spoken = `${update.committed}${update.interim}`;
        publish(
          fieldRef.current,
          joinVoiceText(anchorRef.current, spoken, FIELD_LIMIT[fieldRef.current]),
        );
      },
      onerror: (code: VoiceCaptureErrorCode) => {
        setListening(false);
        setVoiceNote(voiceErrorCopy(code));
      },
      onend: () => setListening(false),
    });
    captureRef.current = capture;
    setListening(true);
    capture.start();
  };

  const onFieldInput = (field: VoiceField, value: string) => {
    if (listening) stopVoice();
    publish(field, value);
  };

  const continueFromKeyboard = (event: KeyboardEvent<HTMLElement>) => {
    if (!isContinueChord(event)) return;
    event.preventDefault();
    if (!hasBody || receiving) return;
    stopVoice();
    if (tagDraft.trim()) addTag();
    if (awaitingSeed) onSend();
    else onLeave();
  };

  const phase = listening
    ? "listening"
    : hasBody || question
      ? "writing"
      : "rest";

  const saveLabel =
    saveState === "error"
      ? "Couldn’t save"
      : !hasBody
        ? ""
        : saveState === "saving"
          ? "Saving…"
          : saveState === "saved"
            ? "Saved"
            : saveState === "offline"
              ? "Saved on this device"
              : "";

  const earlierQuestion =
    state.entry.followUp &&
    !state.entry.followUp.skipped &&
    state.stage !== "new" &&
    state.stage !== "writing" &&
    state.stage !== "reflection-offered"
      ? state.entry.followUp
      : undefined;
  const answerId =
    state.stage === "second-reflection-offered"
      ? "second-follow-up-response"
      : "follow-up-response";

  const focusSheet = (event: MouseEvent<HTMLElement>) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    if (target.closest("button, a, input, textarea, select, label")) return;
    event.preventDefault();
    const next = asks && !receiving ? answerRef.current : bodyRef.current;
    next?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!asks || receiving) return;
    const frame = window.requestAnimationFrame(() => {
      answerRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [asks, question?.id, receiving]);

  useEffect(() => {
    if (!showCrisis) return;
    const frame = window.requestAnimationFrame(() => {
      cardRef.current
        ?.querySelector(".sj-crisis")
        ?.scrollIntoView({ block: "nearest" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [showCrisis]);

  useEffect(() => {
    if (!quietReply) return;
    const frame = window.requestAnimationFrame(() => {
      const leave = leaveRef.current;
      if (!leave || leave.disabled) return;
      leave.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [quietReply, question?.id]);

  const gardenLine =
    question && !receiving ? (
      <p
        className="sj-converse__ask"
        id="sj-converse-ask"
        key={question.id}
        {...(asks ? {} : { role: "status" as const })}
      >
        {question.renderedText}
      </p>
    ) : null;

  const addTag = () => {
    const next = tagDraft.trim();
    if (!next || !onTags) return;
    const existing = state.entry.tags.map((tag) => tag.toLocaleLowerCase());
    if (existing.includes(next.toLocaleLowerCase())) {
      setTagDraft("");
      return;
    }
    onTags([...state.entry.tags, next].slice(0, 12));
    setTagDraft("");
  };

  return (
    <>
      <div className="sj-converse__veil" aria-hidden="true" />
      <main
        ref={cardRef}
        className="sj-converse"
        id="main-content"
        tabIndex={-1}
        data-phase={phase}
        data-stage={state.stage}
        data-return-bud={showReturnBud || undefined}
        data-crisis={showCrisis || undefined}
        data-mood={onMood && !receiving ? true : undefined}
        data-alert={completionError ? "true" : undefined}
        aria-labelledby="sj-converse-heading"
        onMouseDown={focusSheet}
      >
        <h1 id="sj-converse-heading" className="sj-converse__sr">
          {showOpening ? "Revisit this memory" : "Journal"}
        </h1>
        <div className="sj-converse__bar">
          <button
            type="button"
            className="sj-converse__close"
            data-converse-control="close"
            aria-label="Leave journal unfinished"
            onClick={() => {
              stopVoice();
              onClose();
            }}
          >
            <XIcon aria-hidden size={16} />
          </button>
          <SaveStatus label={saveLabel} />
        </div>
        {saveState === "error" ? (
          <p className="sj-converse__save-error" role="alert">
            Couldn’t save this page.
            {onRetrySave ? (
              <button
                type="button"
                className="sj-converse__retry"
                onClick={onRetrySave}
              >
                Try again
              </button>
            ) : null}
          </p>
        ) : null}
        <div className="sj-converse__scroll">
        {resumed ? (
          <p className="sj-converse__resumed">
            Your thought is still here.
            {onFresh ? (
              <button
                type="button"
                className="sj-converse__fresh"
                data-converse-control="fresh"
                onClick={onFresh}
              >
                Start a fresh page
              </button>
            ) : null}
          </p>
        ) : null}

        <div className="sj-converse__thread">
          {showOpening ? (
            <p className="sj-converse__prompt" id="sj-converse-prompt">
              {state.entry.prompt.renderedText}
            </p>
          ) : null}
          {earlierQuestion ? (
            <div className="sj-converse__earlier">
              <p className="sj-converse__ask">{earlierQuestion.renderedText}</p>
              {earlierQuestion.response.trim() ? (
                <p className="sj-converse__said">{earlierQuestion.response}</p>
              ) : null}
            </div>
          ) : null}
          {state.entry.followUp?.skipped ? (
            <div className="sj-turn sj-turn--seed">
              <span className="sj-turn__who">Seed</span>
              <p className="sj-converse__ask">{state.entry.followUp.renderedText}</p>
            </div>
          ) : null}
          {gardenLine ? (
            <div className="sj-turn sj-turn--seed">
              <span className="sj-turn__who">Seed</span>
              {gardenLine}
            </div>
          ) : null}
        </div>

        {receiving ? (
          <p className="sj-converse__listening" role="status">
            Your sakura is receiving your care…
          </p>
        ) : (
          <div className="sj-converse__composer" data-split={asks || undefined}>
            <label className="sj-converse__sr" htmlFor="journal-body">
              Journal entry
            </label>
            <textarea
              id="journal-body"
              ref={bodyRef}
              className="sj-converse__field"
              data-converse-control="body"
              value={state.entry.body}
              placeholder="Write to the seed…"
              onKeyDown={continueFromKeyboard}
              maxLength={FIELD_LIMIT.body}
              rows={asks ? 3 : 5}
              autoFocus={!asks}
              spellCheck
              onFocus={() =>
                setFocusChoice({ stage: state.stage, field: "body" })
              }
              onChange={(event) => onFieldInput("body", event.target.value)}
              onBlur={() => onBlur()}
            />
            {asks ? (
              <textarea
                id={answerId}
                ref={answerRef}
                className="sj-converse__field sj-converse__field--answer"
                data-converse-control="answer"
                aria-labelledby="sj-converse-ask"
                value={answer}
                placeholder="One honest sentence is enough…"
                maxLength={FIELD_LIMIT["follow-up"]}
                rows={2}
                spellCheck
                onKeyDown={continueFromKeyboard}
                onFocus={() =>
                  setFocusChoice({
                    stage: state.stage,
                    field:
                      state.stage === "second-reflection-offered"
                        ? "second"
                        : "follow-up",
                  })
                }
                onChange={(event) =>
                  onFieldInput(
                    state.stage === "second-reflection-offered"
                      ? "second"
                      : "follow-up",
                    event.target.value,
                  )
                }
                onBlur={() => onBlur()}
              />
            ) : null}
            {canSpeak ? (
              <button
                type="button"
                className="sj-converse__mic"
                data-converse-control="dictate"
                aria-pressed={listening}
                aria-label={listening ? "Stop dictating" : "Dictate"}
                onClick={() => {
                  if (listening) stopVoice();
                  else startVoice(question ? focused : "body");
                }}
              >
                <MicrophoneIcon aria-hidden size={18} weight="regular" />
              </button>
            ) : null}
          </div>
        )}
        {showCrisis && !receiving ? <CrisisSupportCard /> : null}
        {!receiving && (onCategory || onTags || onMood) ? (
          <div className="sj-converse__details" data-open={detailsOpen || undefined}>
            <button
              type="button"
              className="sj-converse__details-toggle"
              data-converse-control="details"
              aria-expanded={detailsOpen}
              aria-controls="sj-converse-details"
              onClick={() => {
                if (detailsOpen && tagDraft.trim()) addTag();
                setDetailsOpen((open) => !open);
              }}
            >
              <span>Add details</span>
              <small>
                {[
                  onCategory
                    ? CATEGORY_CHIPS.find(
                        (item) => item.value === state.entry.prompt.category,
                      )?.label
                    : null,
                  onMood && state.entry.mood
                    ? JOURNAL_MOOD_LABELS[state.entry.mood]
                    : null,
                  onTags && state.entry.tags.length > 0
                    ? `${state.entry.tags.length} tag${state.entry.tags.length === 1 ? "" : "s"}`
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ") || "Category · Mood · Tag"}
              </small>
            </button>
            {detailsOpen ? (
              <div className="sj-converse__meta" id="sj-converse-details">
                {onCategory ? (
                  <div
                    className="sj-converse__chips"
                    role="group"
                    aria-label="Optional category"
                  >
                    {CATEGORY_CHIPS.map((item) => (
                      <button
                        key={item.value}
                        type="button"
                        className="sj-converse__chip"
                        aria-pressed={state.entry.prompt.category === item.value}
                        onClick={() => onCategory(item.value)}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                ) : null}
                {onTags ? (
                  <div className="sj-converse__tags">
                    {state.entry.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        className="sj-converse__tag"
                        aria-label={`Remove tag ${tag}`}
                        onClick={() =>
                          onTags(state.entry.tags.filter((item) => item !== tag))
                        }
                      >
                        {tag}
                      </button>
                    ))}
                    <label className="sj-converse__sr" htmlFor="journal-tag">
                      Add a tag
                    </label>
                    <input
                      id="journal-tag"
                      className="sj-converse__tag-input"
                      value={tagDraft}
                      maxLength={32}
                      placeholder="Add a tag"
                      onChange={(event) => setTagDraft(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key !== "Enter") return;
                        event.preventDefault();
                        addTag();
                      }}
                      onBlur={() => {
                        if (tagDraft.trim()) addTag();
                        onBlur();
                      }}
                    />
                  </div>
                ) : null}
                {onMood ? (
                  <MoodCheckIn
                    compact
                    value={state.entry.mood}
                    onChange={onMood}
                  />
                ) : null}
              </div>
            ) : (
              <div id="sj-converse-details" hidden />
            )}
          </div>
        ) : null}
        {awaitingSeed ? (
          <p className="sj-converse__hint" id="sj-send-hint">
            Send this to the seed when you are ready. {continueHint()}.
          </p>
        ) : (
          <p className="sj-converse__hint" id="sj-send-hint">
            {continueHint()}.
          </p>
        )}

        {listening ? (
          <p className="sj-converse__listening" role="status">
            Listening
          </p>
        ) : null}
        {voiceNote ? (
          <p className="sj-converse__dictate-note" role="status">
            {voiceNote}
          </p>
        ) : listening ? (
          <p className="sj-converse__dictate-note" role="status">
            Only these words are saved. This browser may send audio to its own
            speech service. Seed Journal does not keep the recording.
          </p>
        ) : null}
        {question?.renderedText.includes("?") && answer.trim() && !receiving ? (
          <input
            id="seed-insight"
            className="sj-converse__carry-line"
            data-converse-control="insight"
            aria-label="One line to carry, if you want"
            value={state.entry.seedInsight}
            maxLength={1_000}
            placeholder="A sentence worth keeping, if you want one."
            onChange={(event) => onInsight(event.target.value)}
            onBlur={() => onBlur()}
            onKeyDown={continueFromKeyboard}
          />
        ) : null}
        {showReturnBud ? (
          <button
            type="button"
            className="sj-return-bud-choice sj-converse__return-bud"
            data-converse-control="return-bud"
            aria-pressed={returnBudWaiting}
            data-selected={returnBudWaiting || undefined}
            onClick={() => onReturnBud?.(!returnBudWaiting)}
          >
            <FlowerLotusIcon aria-hidden size={20} weight="regular" />
            <span>
              <strong>Bring this back tomorrow</strong>
              <small>A patient bud, only when you return.</small>
            </span>
            <i aria-hidden />
          </button>
        ) : null}
        </div>

        <div className="sj-converse__actions">
          {showSkip ? (
            <button
              type="button"
              className="sj-converse__quiet"
              data-converse-control="skip"
              onClick={() => {
                stopVoice();
                onSkip();
              }}
            >
              Leave open
            </button>
          ) : null}
          <button
            ref={leaveRef}
            type="button"
            className="sj-converse__leave"
            data-converse-control={awaitingSeed ? "send" : "leave"}
            aria-disabled={!hasBody || receiving ? true : undefined}
            aria-describedby={
              awaitingSeed
                ? "sj-send-hint"
                : !hasBody
                  ? "sj-converse-leave-hint"
                  : undefined
            }
            disabled={!hasBody || receiving}
            onClick={() => {
              if (!hasBody || receiving) return;
              stopVoice();
              if (tagDraft.trim()) addTag();
              if (awaitingSeed) onSend();
              else onLeave();
            }}
          >
            {awaitingSeed ? "Send" : "Leave with the tree"}
          </button>
          <p id="sj-converse-leave-hint" className="sj-converse__sr">
            A few words are needed.
          </p>
        </div>
        {completionError ? (
          <p className="sj-converse__dictate-note" role="alert">
            {completionError}
          </p>
        ) : null}
      </main>
    </>
  );
}
