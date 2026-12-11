"use client";

import { useState, type FormEvent } from "react";
import CustomerAssistant from "./CustomerAssistant";

type Session = {
  Administrative: number;
  Administrative_Duration: number;
  Informational: number;
  Informational_Duration: number;
  ProductRelated: number;
  ProductRelated_Duration: number;
  SpecialDay: number;
  Month: string;
  OperatingSystems: number;
  Browser: number;
  Region: number;
  TrafficType: number;
  VisitorType: string;
  Weekend: boolean;
};

type NumericKey = {
  [K in keyof Session]:
    Session[K] extends number ? K : never;
}[keyof Session];

type AnalysisResponse = {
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

const initialSession: Session = {
  Administrative: 0,
  Administrative_Duration: 0,
  Informational: 0,
  Informational_Duration: 0,
  ProductRelated: 5,
  ProductRelated_Duration: 240,
  SpecialDay: 0,
  Month: "Feb",
  OperatingSystems: 1,
  Browser: 1,
  Region: 1,
  TrafficType: 1,
  VisitorType: "Returning_Visitor",
  Weekend: false,
};

const numericFields: {
  key: NumericKey;
  label: string;
  min: number;
  step: string;
  max?: number;
}[] = [
  {
    key: "Administrative",
    label: "Administrative Pages",
    min: 0,
    step: "1",
  },
  {
    key: "Administrative_Duration",
    label: "Administrative Duration (seconds)",
    min: 0,
    step: "any",
  },
  {
    key: "Informational",
    label: "Informational Pages",
    min: 0,
    step: "1",
  },
  {
    key: "Informational_Duration",
    label: "Informational Duration (seconds)",
    min: 0,
    step: "any",
  },
  {
    key: "ProductRelated",
    label: "Product Pages Viewed",
    min: 0,
    step: "1",
  },
  {
    key: "ProductRelated_Duration",
    label: "Product Page Duration (seconds)",
    min: 0,
    step: "any",
  },
  {
    key: "SpecialDay",
    label: "Special Day Proximity (0–1)",
    min: 0,
    max: 1,
    step: "any",
  },
  {
    key: "OperatingSystems",
    label: "Operating System ID",
    min: 1,
    step: "1",
  },
  {
    key: "Browser",
    label: "Browser ID",
    min: 1,
    step: "1",
  },
  {
    key: "Region",
    label: "Region ID",
    min: 1,
    step: "1",
  },
  {
    key: "TrafficType",
    label: "Traffic Type ID",
    min: 1,
    step: "1",
  },
];

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-300 " +
  "bg-white px-3 py-2.5 text-sm text-slate-900 " +
  "outline-none focus:border-emerald-600 " +
  "focus:ring-2 focus:ring-emerald-100";

const engagementLevels = [
  { label: "Low", segment: "Low Engagement Browsers" },
  { label: "Moderate", segment: "Moderate Engagement Browsers" },
  { label: "High", segment: "High Engagement Browsers" },
] as const;

export default function SessionAnalysis() {
  const [session, setSession] =
    useState<Session>(initialSession);

  const [result, setResult] =
    useState<AnalysisResponse | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function update<K extends keyof Session>(
    key: K,
    value: Session[K]
  ) {
    setSession((previous) => ({
      ...previous,
      [key]: value,
    }));
  }

  async function handleAnalyze(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(session),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Analysis request failed."
        );
      }

      if (
        !data.purchase_prediction ||
        !data.segmentation ||
        !data.decision
      ) {
        throw new Error(
          "The analysis response is incomplete."
        );
      }

      setResult(data as AnalysisResponse);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Unable to complete analysis."
      );
    } finally {
      setLoading(false);
    }
  }

  const probability = result
    ? result.purchase_prediction.purchase_probability * 100
    : 0;

  return (
    <section
      id="session-analysis"
      className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
    >
      <div className="mb-7">
        <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
          Nattoguard V2 Analysis
        </p>
        <h2 className="mt-2 text-2xl font-bold text-slate-900">
          Customer Session Analysis
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Enter a browsing session to request purchase-intent
          prediction, engagement segmentation, and
          experimental decision recommendations.
        </p>
      </div>

      <form onSubmit={handleAnalyze}>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {numericFields.map((field) => (
            <label
              key={field.key}
              className="block text-sm font-medium text-slate-700"
            >
              {field.label}
              <input
                type="number"
                required
                min={field.min}
                max={field.max}
                step={field.step}
                value={session[field.key]}
                onChange={(event) =>
                  update(
                    field.key,
                    Number(event.target.value)
                  )
                }
                className={inputClass}
              />
            </label>
          ))}

          <label className="block text-sm font-medium text-slate-700">
            Month
            <select
              value={session.Month}
              onChange={(event) =>
                update("Month", event.target.value)
              }
              className={inputClass}
            >
              {[
                "Feb", "Mar", "May", "June", "Jul",
                "Aug", "Sep", "Oct", "Nov", "Dec",
              ].map((month) => (
                <option key={month} value={month}>
                  {month}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm font-medium text-slate-700">
            Visitor Type
            <select
              value={session.VisitorType}
              onChange={(event) =>
                update("VisitorType", event.target.value)
              }
              className={inputClass}
            >
              <option value="Returning_Visitor">
                Returning Visitor
              </option>
              <option value="New_Visitor">
                New Visitor
              </option>
              <option value="Other">
                Other
              </option>
            </select>
          </label>

          <label className="flex items-center gap-3 self-end rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={session.Weekend}
              onChange={(event) =>
                update("Weekend", event.target.checked)
              }
              className="h-4 w-4 accent-emerald-700"
            />
            Weekend Visit
          </label>
        </div>

        <div className="mt-7 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Analyzing Session..." : "Analyze Session"}
          </button>

          <p className="text-xs text-slate-500">
            Default values are an illustrative browsing session.
          </p>
        </div>
      </form>

      <div aria-live="polite">
        {error && (
          <div
            role="alert"
            className="mt-7 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        {result && (
          <div className="mt-9 border-t border-slate-200 pt-8">
            <h3 className="mb-5 text-xl font-bold text-slate-900">
              AI Analysis Results
            </h3>

            <div className="grid gap-5 md:grid-cols-2">
              <article className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Estimated Purchase Probability
                    </p>

                    <p className="mt-3 text-4xl font-bold tracking-tight text-slate-900">
                      {probability.toFixed(1)}%
                    </p>
                  </div>

                  <span
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      result.purchase_prediction.flagged_for_review
                        ? "bg-amber-100 text-amber-900"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {result.purchase_prediction.flagged_for_review
                      ? "Above screening threshold"
                      : "Below screening threshold"}
                  </span>
                </div>

                <div className="mt-7">
                  <div className="relative h-3 rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                      style={{
                        width: `${Math.max(0, Math.min(100, probability))}%`,
                      }}
                    />

                    <div
                      className="absolute top-[-6px] h-6 w-0.5 bg-slate-900"
                      style={{
                        left: `${
                          result.purchase_prediction.decision_threshold * 100
                        }%`,
                      }}
                      title="Model screening threshold"
                    />
                  </div>

                  <div className="mt-3 flex justify-between text-xs text-slate-500">
                    <span>0%</span>
                    <span>100%</span>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm text-slate-600">
                      Screening Threshold
                    </span>

                    <span className="text-sm font-semibold text-slate-900">
                      {(
                        result.purchase_prediction.decision_threshold * 100
                      ).toFixed(1)}
                      %
                    </span>
                  </div>

                  <p className="mt-3 text-xs leading-5 text-slate-500">
                    This calibrated probability is a model estimate,
                    not a guaranteed purchase outcome. The threshold
                    is used for experimental screening and does not
                    establish customer value or revenue impact.
                  </p>
                </div>
              </article>

              <article className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-600">
                      Behavioral Engagement Segment
                    </p>
                    <p className="mt-3 text-xl font-bold text-slate-900">
                      {result.segmentation.behavior_segment}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700">
                    K-Means · 3 segments
                  </span>
                </div>

                <p className="mt-4 text-sm leading-6 text-slate-600">
                  Browsing-engagement category assigned to this session.
                </p>

                <div
                  className="mt-6 grid grid-cols-3 gap-2"
                  aria-label="Browsing engagement segment categories"
                >
                  {engagementLevels.map((level) => {
                    const selected =
                      result.segmentation.behavior_segment === level.segment;

                    return (
                      <div
                        key={level.segment}
                        className={`rounded-lg border px-2 py-3 text-center text-xs font-semibold ${
                          selected
                            ? "border-emerald-600 bg-emerald-100 text-emerald-900"
                            : "border-slate-200 bg-white text-slate-500"
                        }`}
                      >
                        {level.label}
                        {selected && (
                          <span className="mt-1 block text-[10px] font-medium">
                            Selected
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-4 text-sm">
                  <span className="text-slate-600">Cluster identifier</span>
                  <span className="font-semibold text-slate-900">
                    {result.segmentation.cluster_id}
                  </span>
                </div>

                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Segment labels describe browsing patterns, not purchase
                  probability or customer value. Cluster identifiers are
                  category IDs, not ranked scores.
                </p>
              </article>
            </div>

            <article className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-slate-900 p-6 text-white">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
                      Decision Intelligence · Rule-Based Policy
                    </p>
                    <h4 className="mt-3 text-2xl font-bold tracking-tight">
                      {result.decision.priority}
                    </h4>
                    <p className="mt-2 text-sm leading-6 text-slate-300">
                      Experimental next-step recommendation for this browsing session.
                    </p>
                  </div>
                  <span className="rounded-full border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200">
                    Decision support only
                  </span>
                </div>
              </div>

              <div className="grid gap-4 p-6 md:grid-cols-2">
                <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                    Suggested Action
                  </p>
                  <p className="mt-3 text-sm leading-7 text-slate-800">
                    {result.decision.suggested_action}
                  </p>
                </section>

                <section className="rounded-xl border border-slate-200 bg-slate-50 p-5">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-700">
                    Decision Rationale
                  </p>
                  <p className="mt-3 text-sm leading-7 text-slate-700">
                    {result.decision.rationale}
                  </p>
                </section>
              </div>

              <div className="grid gap-4 px-6 pb-6 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Suggested Assistant Workflow
                  </p>
                  <p className="mt-2 break-words text-sm font-semibold capitalize text-slate-900">
                    {result.decision.chatbot_route.replaceAll("_", " ")}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-slate-500">
                    Routing suggestion only; no chatbot action has been initiated.
                  </p>
                </div>

                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <p className="text-xs font-medium text-amber-900">
                    Review Status
                  </p>
                  <p className="mt-2 text-sm font-semibold text-amber-950">
                    {result.decision.requires_human_review
                      ? "Human review required"
                      : "Human review recommended"}
                  </p>
                  <p className="mt-2 text-xs leading-5 text-amber-900">
                    Validate the recommendation before any operational use.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-xs leading-5 text-slate-600">
                  This is experimental, rule-based decision support. It is not
                  proof of improved revenue or customer value, and it does not
                  automatically send messages, offer discounts, or change any
                  customer account.
                </p>
              </div>
            </article>
            <CustomerAssistant analysis={result} />
          </div>
        )}
      </div>
    </section>
  );
}
