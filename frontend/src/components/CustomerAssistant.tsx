
"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

export type AssistantAnalysis = {
  purchase_prediction: {
    purchase_probability: number;
    decision_threshold: number;
    flagged_for_review: boolean;
  };
  segmentation: {
    cluster_id: number;
    behavior_segment: string;
  };
  decision: {
    priority: string;
    suggested_action: string;
    rationale: string;
    chatbot_route: string;
    requires_human_review: boolean;
  };
};

type ChatMessage = {
  id: number;
  role: "assistant" | "user";
  content: string;
};

const startingMessage: ChatMessage = {
  id: 0,
  role: "assistant",
  content:
    "I can explain the current session's purchase estimate, engagement segment, " +
    "and experimental decision. This is a rule-based demonstration, not an LLM or live customer-support service.",
};

const prompts = [
  "Explain the purchase probability",
  "Why this engagement segment?",
  "What action is suggested?",
  "Can you provide product details?",
] as const;

const workflowDescriptions: Record<string, string> = {
  checkout_support:
    "Checkout support is the suggested workflow. In a future version it could show verified checkout-help resources; no checkout activity is currently performed.",
  product_information:
    "Product information is the suggested workflow. A verified product catalog would be needed before offering product-specific answers.",
  product_faq:
    "Product FAQ is the suggested workflow. An approved FAQ knowledge base would be needed before answering product or policy questions.",
  general_awareness:
    "General awareness is the suggested workflow. No messages or campaigns are sent by this demonstration.",
};

function getReply(
  question: string,
  analysis: AssistantAnalysis
): string {
  const q = question.toLowerCase();
  const prediction = analysis.purchase_prediction;
  const segment = analysis.segmentation;
  const decision = analysis.decision;

  if (
    /\b(product|catalog|catalogue|stock|price|pricing|shipping|delivery|refund|return policy|inventory|discount)\b/.test(q)
  ) {
    return (
      "No verified product catalog, inventory, prices, delivery terms, or refund policy " +
      "is connected yet. I can't confirm any product-specific details. " +
      "An approved knowledge source would be required to provide them."
    );
  }

  if (
    /\b(why|reason|rationale|explain)\b/.test(q) &&
    /\b(segment|engagement|cluster)\b/.test(q)
  ) {
    return (
      `K-Means assigned this session to “${segment.behavior_segment}” ` +
      `(cluster ${segment.cluster_id}) based on the fitted browsing-feature model. ` +
      "This label describes an engagement pattern, not customer value. " +
      "Feature-level explanations for the cluster assignment have not been implemented."
    );
  }

  if (/\b(why|reason|rationale)\b/.test(q)) {
    return (
      `The decision engine gives this rationale: ${decision.rationale} ` +
      "This is a rule-based policy recommendation and requires review before use."
    );
  }

  if (
    /\b(probability|prediction|predict|threshold|flagged|score|purchase intent)\b/.test(q)
  ) {
    const probability = (
      prediction.purchase_probability * 100
    ).toFixed(1);

    const threshold = (
      prediction.decision_threshold * 100
    ).toFixed(1);

    const status = prediction.flagged_for_review
      ? "flagged for screening review"
      : "not flagged by the screening threshold";

    return (
      `The model estimates a ${probability}% probability of purchase for this session. ` +
      `The experimental screening threshold is ${threshold}%, so this session is ${status}. ` +
      "This is a calibrated model estimate, not a guaranteed outcome or evidence of increased revenue."
    );
  }

  if (/\b(segment|engagement|cluster)\b/.test(q)) {
    return (
      `The fitted K-Means model assigned “${segment.behavior_segment}” ` +
      `(cluster ${segment.cluster_id}). The cluster ID is a category identifier, not a score or rank.`
    );
  }

  if (/\b(route|workflow|chatbot|assistant)\b/.test(q)) {
    return (
      workflowDescriptions[decision.chatbot_route] ??
      "The decision engine returned an assistant-workflow label, but no approved workflow content is connected yet."
    );
  }

  if (/\b(action|suggest|recommend|next|priority)\b/.test(q)) {
    return (
      `Current decision: ${decision.priority}. Suggested action: ${decision.suggested_action} ` +
      "This is an experimental recommendation only. A person must review it before any operational use."
    );
  }

  if (/\b(human|review|automate|send|contact)\b/.test(q)) {
    return (
      "The decision engine marks recommendations for human review. " +
      "This prototype never sends customer messages, changes accounts, places orders, " +
      "or launches marketing campaigns."
    );
  }

  return (
    "I can explain the purchase probability, the engagement segment, " +
    "the decision rationale, and the suggested next action. " +
    "For verified product details or live account help, a separate approved data source is needed."
  );
}

export default function CustomerAssistant({
  analysis,
}: {
  analysis: AssistantAnalysis;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    startingMessage,
  ]);

  const [input, setInput] = useState("");

  const nextId = useRef(1);

  const chatLog = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (chatLog.current) {
      chatLog.current.scrollTop =
        chatLog.current.scrollHeight;
    }
  }, [messages]);

  function ask(question: string) {
    const clean = question.trim().slice(0, 300);

    if (!clean) return;

    const reply = getReply(clean, analysis);
    const id = nextId.current;

    nextId.current += 2;

    // TypeScript fix: explicitly type both chat messages.
    const newMessages: ChatMessage[] = [
      {
        id,
        role: "user",
        content: clean,
      },
      {
        id: id + 1,
        role: "assistant",
        content: reply,
      },
    ];

    setMessages((previous) =>
      [...previous, ...newMessages].slice(-20)
    );

    setInput("");
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask(input);
  }

  return (
    <section
      aria-labelledby="customer-assistant-heading"
      className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 bg-slate-900 px-6 py-5 text-white">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Nattoguard V2 · Guided Help
          </p>

          <h4
            id="customer-assistant-heading"
            className="mt-2 text-xl font-bold"
          >
            Customer Assistant Preview
          </h4>

          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">
            Explore the current analysis and the suggested
            support workflow.
          </p>
        </div>

        <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200">
          Rule-based · No LLM
        </span>
      </div>

      <div className="p-5 md:p-6">
        <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm">
          <p className="font-semibold text-emerald-900">
            Suggested workflow
          </p>

          <p className="mt-1 capitalize text-emerald-900">
            {analysis.decision.chatbot_route.replaceAll("_", " ")}
          </p>

          <p className="mt-2 text-xs leading-5 text-emerald-900">
            This workflow is recommended by the decision
            engine. No customer action is triggered.
          </p>
        </div>

        <div
          aria-label="Assistant conversation"
          aria-live="polite"
          ref={chatLog}
          className="max-h-80 space-y-4 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-4"
        >
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${
                message.role === "user"
                  ? "justify-end"
                  : "justify-start"
              }`}
            >
              <div
                className={`max-w-[90%] rounded-xl px-4 py-3 text-sm leading-6 md:max-w-[80%] ${
                  message.role === "user"
                    ? "bg-emerald-700 text-white"
                    : "border border-slate-200 bg-white text-slate-800"
                }`}
              >
                {message.content}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => ask(prompt)}
              className="rounded-full border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:border-emerald-600 hover:text-emerald-800"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={submit}
          className="mt-5 flex flex-col gap-3 sm:flex-row"
        >
          <label
            className="sr-only"
            htmlFor="assistant-question"
          >
            Ask about this analysis
          </label>

          <input
            id="assistant-question"
            value={input}
            onChange={(event) =>
              setInput(event.target.value)
            }
            maxLength={300}
            placeholder="Ask about this session's analysis..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100"
          />

          <button
            type="submit"
            disabled={!input.trim()}
            className="rounded-lg bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </form>

        <p className="mt-4 text-xs leading-5 text-slate-500">
          Demonstration only: responses use fixed rules and
          current session outputs. No product catalog,
          order system, live support service, or language
          model is connected. Do not enter personal or
          payment information.
        </p>
      </div>
    </section>
  );
}
