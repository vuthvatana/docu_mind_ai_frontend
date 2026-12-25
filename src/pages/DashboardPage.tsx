import {
  CircleAlert,
  Download,
  FileCheck2,
  FileText,
  MessageCircleQuestion,
  RefreshCw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useOutletContext } from "react-router-dom";

import {
  ChartCard,
  DailyColumns,
  RankedBars,
  SegmentedBar,
  StatTile,
  type Part,
} from "../components/dashboard/Charts";
import TodoList from "../components/dashboard/TodoList";
import { downloadBlob } from "../lib/code";
import { toCsv } from "../lib/csv";
import { compact, comparedWith, formatBytes, percent, shares, shortDate } from "../lib/dashboard";
import { formatRelative } from "../lib/format";
import { dashboardTodos } from "../lib/todo";
import { api, getErrorMessage } from "../services/api";
import type { DashboardData, Outcome } from "../types/dashboard";
import type { LayoutContext } from "../types/layout";

const PERIODS = [7, 30, 90];

const OUTCOMES: { key: Outcome; name: string; color: string; ink: string }[] = [
  { key: "documents", name: "From your documents", color: "var(--chart-1)", ink: "#ffffff" },
  { key: "web", name: "From the web", color: "var(--chart-2)", ink: "#ffffff" },
  { key: "general", name: "General chat", color: "var(--chart-3)", ink: "#ffffff" },
  { key: "not_found", name: "Not found", color: "var(--chart-4)", ink: "var(--chart-on-4)" },
];

/** The figures on the page, for a spreadsheet. */
function exportFigures(data: DashboardData) {
  const rows = [
    ["Section", "Name", "Count"],
    ...data.questions_per_day.map((day) => ["Questions per day", day.date, day.count]),
    ...OUTCOMES.map((o) => ["Where answers came from", o.name, data.outcomes[o.key]]),
    ["Ratings", "Up", data.ratings_up],
    ["Ratings", "Down", data.ratings_down],
    ...data.most_cited.map((doc) => ["Most used documents", doc.filename, doc.count]),
    ...data.documents.by_type.map((type) => ["Documents by type", type.name, type.count]),
  ];
  const last = data.questions_per_day[data.questions_per_day.length - 1]?.date ?? "";
  downloadBlob(
    new Blob([toCsv(rows)], { type: "text/csv;charset=utf-8" }),
    `documind-${data.days}-days-to-${last}.csv`,
  );
}

/** Figures about the user's documents, questions, answers and ratings. */
export default function DashboardPage() {
  const { documents, openUploadDialog } = useOutletContext<LayoutContext>();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (period: number) => {
    setLoading(true);
    try {
      setData(await api.getDashboard(period));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(days);
  }, [days, load]);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl animate-fade-in space-y-6 px-4 pt-4 pb-10 lg:px-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-ink">Dashboard</h2>
          <p className="mt-1 text-sm text-ink-2">
            How your documents and chats are used. Counted from your own data; nothing is sent
            to a model.
          </p>
        </div>

        {/* One filter row above everything it scopes. */}
        <div className="flex flex-wrap items-center gap-3">
          <div role="radiogroup" aria-label="Period" className="flex rounded-lg border border-line bg-surface p-0.5 shadow-card">
            {PERIODS.map((period) => (
              <button
                key={period}
                type="button"
                role="radio"
                aria-checked={days === period}
                onClick={() => setDays(period)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  days === period ? "bg-primary text-on-primary" : "text-ink-2 hover:bg-hover"
                }`}
              >
                Last {period} days
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void load(days)}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-2 hover:bg-hover disabled:opacity-60"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => data && exportFigures(data)}
            disabled={!data || loading}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink-2 hover:bg-hover disabled:opacity-60"
          >
            <Download className="size-4" />
            Export CSV
          </button>
        </div>

        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            <CircleAlert className="size-4 shrink-0" />
            {error}
          </p>
        )}

        {!data && loading && <p className="text-sm text-ink-3">Loading the dashboard...</p>}

        {/* While new figures load, the old ones stay, dimmed: no jump, no flash. */}
        {data && (
          <div className={`space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {!documents.loading && (
              <TodoList todos={dashboardTodos(data, documents.documents)} onUpload={openUploadDialog} />
            )}
            <Figures data={data} />
          </div>
        )}
      </div>
    </div>
  );
}

function Figures({ data }: { data: DashboardData }) {
  const { documents: docs, outcomes } = data;
  const fromDocuments = outcomes.documents + outcomes.web + outcomes.not_found; // Documents mode
  const hitRate = percent(outcomes.documents, fromDocuments);
  const rated = data.ratings_up + data.ratings_down;
  const liked = percent(data.ratings_up, rated);
  const parts: Part[] = OUTCOMES.map((o) => ({ name: o.name, count: outcomes[o.key], color: o.color, ink: o.ink }));
  const answerShares = shares(parts.map((part) => part.count));
  const period = `the last ${data.days} days`;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Questions"
          value={compact(data.questions)}
          detail={comparedWith(data.questions, data.questions_before, data.days)}
          icon={MessageCircleQuestion}
        />
        <StatTile
          label="Answered from documents"
          icon={FileText}
          value={hitRate === null ? "–" : `${hitRate}%`}
          detail={
            fromDocuments
              ? `${outcomes.documents} of ${fromDocuments} in Documents mode`
              : "No questions in Documents mode yet"
          }
        />
        <StatTile
          label="Helpful answers"
          icon={ThumbsUp}
          value={liked === null ? "–" : `${liked}%`}
          detail={rated ? `${data.ratings_up} rated up, ${data.ratings_down} down` : "No answers rated yet"}
        />
        <StatTile
          label="Documents ready"
          icon={FileCheck2}
          value={`${docs.indexed} of ${docs.total}`}
          detail={
            docs.failed ? (
              <span className="flex items-center gap-1 text-danger">
                <CircleAlert className="size-3.5" />
                {docs.failed} failed
              </span>
            ) : docs.processing ? (
              `${docs.processing} still indexing`
            ) : (
              "All indexed"
            )
          }
        />
      </div>

      <ChartCard
        title="Questions per day"
        subtitle={`${compact(data.questions)} in ${period}`}
        table={{
          columns: ["Day", "Questions"],
          rows: [...data.questions_per_day].reverse().map((day) => [shortDate(day.date), day.count]),
        }}
      >
        <DailyColumns days={data.questions_per_day} />
      </ChartCard>

      <ChartCard
        title="Where answers came from"
        subtitle={
          data.questions
            ? "A rising share of “Not found” means your documents or the search need attention."
            : `No answers in ${period}.`
        }
        table={{
          columns: ["Answer", "Answers", "Share"],
          rows: parts.map((part, index) => [part.name, part.count, `${answerShares[index]}%`]),
        }}
      >
        {data.questions ? (
          <SegmentedBar parts={parts} unit="answers" />
        ) : (
          <p className="text-sm text-ink-3">Ask a question in the chat to see this.</p>
        )}
      </ChartCard>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard
          title="Most used documents"
          subtitle="Answers that cited each document"
          table={{
            columns: ["Document", "Answers"],
            rows: data.most_cited.map((doc) => [doc.filename, doc.count]),
          }}
        >
          <RankedBars
            items={data.most_cited.map((doc) => ({ name: doc.filename, count: doc.count }))}
            empty={`No answer cited a document in ${period}.`}
          />
        </ChartCard>

        <ChartCard
          title="Documents by type"
          subtitle={`${compact(docs.passages)} passages · ${formatBytes(docs.size_bytes)} · ${docs.folders} ${docs.folders === 1 ? "folder" : "folders"}`}
          table={{ columns: ["Type", "Documents"], rows: docs.by_type.map((t) => [t.name, t.count]) }}
        >
          <RankedBars items={docs.by_type} empty="No documents yet." />
        </ChartCard>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <ChartCard title="Answers rated down" subtitle="The latest, to check and improve">
          {data.low_rated.length ? (
            <ul className="space-y-1">
              {data.low_rated.map((item) => (
                <li key={`${item.conversation_id}-${item.created_at}`}>
                  <Link
                    to={`/c/${item.conversation_id}`}
                    className="flex items-start gap-2.5 rounded-lg px-2 py-2 hover:bg-hover"
                  >
                    <ThumbsDown className="mt-0.5 size-4 shrink-0 text-ink-3" />
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-sm text-ink">
                        {item.question || "(question not saved)"}
                      </span>
                      <span className="text-xs text-ink-3">{formatRelative(item.created_at)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-3">No answers rated down in {period}.</p>
          )}
        </ChartCard>

        <ChartCard
          title="Documents never cited"
          subtitle={`Indexed, but no answer used them in ${period}`}
        >
          {data.never_cited.length ? (
            <ul className="space-y-1.5">
              {data.never_cited.map((name) => (
                <li key={name} className="truncate text-sm text-ink-2" title={name}>
                  {name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-3">
              {docs.indexed ? "Every indexed document was used." : "No indexed documents yet."}
            </p>
          )}
        </ChartCard>
      </div>
    </>
  );
}
