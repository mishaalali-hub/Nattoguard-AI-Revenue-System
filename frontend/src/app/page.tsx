import SessionAnalysis from "@/components/SessionAnalysis";
export default function Home() {
  const features = [
    {
      title: "Purchase Intent Prediction",
      description:
        "Estimate customer purchase probability using calibrated XGBoost.",
    },
    {
      title: "Behavioral Segmentation",
      description:
        "Identify low, moderate, and high engagement browsing patterns.",
    },
    {
      title: "Decision Intelligence",
      description:
        "Generate explainable recommendations using the Nattoguard decision engine.",
    },
    {
      title: "Customer Assistant",
      description:
        "Explore product-aware guidance and customer support workflows.",
    },
  ];

  return (
    <main className="min-h-screen bg-[#F5F7FA] px-6 py-12 text-slate-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-12 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Nattoguard
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              AI Revenue Intelligence Platform
            </p>
          </div>

          <span className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-600">
            V2 Experimental Platform
          </span>
        </header>

        <section className="mb-10 rounded-2xl bg-slate-900 p-8 text-white shadow-lg">
          <p className="mb-3 text-sm font-medium text-emerald-400">
            MACHINE LEARNING · BUSINESS INTELLIGENCE
          </p>

          <h2 className="max-w-2xl text-3xl font-bold leading-tight">
            Turn customer behavior into explainable insights.
          </h2>

          <p className="mt-4 max-w-2xl text-slate-300">
            Analyze purchase intent, understand browsing engagement,
            and support marketing decisions using validated machine
            learning models and transparent business rules.
          </p>
        </section>
        <SessionAnalysis />
        <section className="grid gap-6 md:grid-cols-2">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"
            >
              <h3 className="text-xl font-semibold">
                {feature.title}
              </h3>

              <p className="mt-3 text-sm leading-7 text-slate-600">
                {feature.description}
              </p>

              <div className="mt-6 text-sm font-semibold text-emerald-700">
                Nattoguard V2
              </div>
            </article>
          ))}
        </section>

        <footer className="mt-12 border-t border-slate-200 pt-6 text-sm text-slate-500">
          Experimental decision-support prototype. Model outputs
          require human review and are not evidence of measured
          revenue improvement.
        </footer>
      </div>
    </main>
  );
}