import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import {
  Calendar,
  CheckSquare,
  Inbox,
  Mail,
  MessageSquareReply,
  TriangleAlert,
  RefreshCw,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

import { PageHeader } from "@/components/PageHeader";
import { CategoryBadge, PriorityBadge } from "@/components/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  dataSource,
  type Category,
  type EmailRecord,
} from "@/lib/mock-data";

const emailsQuery = queryOptions({
  queryKey: ["emails"],
  queryFn: () => dataSource.listEmails(),
});

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Overview · AI Email Executive Assistant" },
      {
        name: "description",
        content:
          "Today's triage overview: emails processed, high-priority items, meetings, tasks, and pending replies.",
      },
      { property: "og:title", content: "Overview · AI Email Executive Assistant" },
      {
        property: "og:description",
        content: "Today's triage overview from your AI email assistant.",
      },
    ],
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(emailsQuery);
    } catch (error) {
      console.error("Loader failed to prefetch emails for Overview:", error);
    }
  },
  component: Overview,
});

const CATEGORY_COLORS: Record<Category, string> = {
  meeting_request: "#3b82f6",
  actionable_task: "#8b5cf6",
  needs_reply: "#f59e0b",
  fyi: "#94a3b8",
  spam: "#ef4444",
};

function StatCard({
  label,
  value,
  icon: Icon,
  hint,
}: {
  label: string;
  value: number | string;
  icon: typeof Mail;
  hint?: string;
}) {
  return (
    <Card className="border-border/70 shadow-none">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tracking-tight text-foreground">{value}</div>
        {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}

function isToday(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  return (
    d.getFullYear() === n.getFullYear() &&
    d.getMonth() === n.getMonth() &&
    d.getDate() === n.getDate()
  );
}

function Overview() {
  const { data: emails, isLoading, isError, error, refetch, isFetching } = useQuery(emailsQuery);

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Overview"
          description="Today's automated triage summary from your AI email assistant."
          actions={
            <Button variant="outline" size="sm" disabled className="gap-2">
              <RefreshCw className="h-4 w-4 animate-spin" />
              Loading...
            </Button>
          }
        />
        <div className="flex min-h-[400px] items-center justify-center p-6">
          <div className="flex flex-col items-center gap-2">
            <RefreshCw className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground font-medium">Fetching live overview data...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !emails) {
    return (
      <div>
        <PageHeader
          title="Overview"
          description="Today's automated triage summary from your AI email assistant."
          actions={
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Retry
            </Button>
          }
        />
        <div className="p-6">
          <Card className="border-destructive/50 bg-destructive/5 shadow-none">
            <CardContent className="flex flex-col items-center justify-center gap-4 py-10 text-center">
              <TriangleAlert className="h-8 w-8 text-destructive" />
              <div>
                <h3 className="text-base font-semibold text-foreground">Failed to load overview data</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {error instanceof Error ? error.message : "The server returned an error while fetching data."}
                </p>
              </div>
              <Button onClick={() => refetch()} className="gap-2">
                <RefreshCw className="h-4 w-4" />
                Try again
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const today = emails.filter((e) => isToday(e.timestamp));
  const stats = {
    total: today.length,
    high: emails.filter((e) => e.priority === "high").length,
    meetings: emails.filter((e) => e.category === "meeting_request").length,
    tasks: emails.filter((e) => e.category === "actionable_task").length,
    replies: emails.filter((e) => e.category === "needs_reply").length,
  };

  const byCategory = CATEGORY_ORDER.map((c) => ({
    name: CATEGORY_LABELS[c],
    key: c,
    value: emails.filter((e) => e.category === c).length,
  })).filter((d) => d.value > 0);

  const recent = emails.slice(0, 10);

  return (
    <div>
      <PageHeader
        title="Overview"
        description="Today's automated triage summary from your AI email assistant."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="gap-2"
          >
            <RefreshCw className={cn("h-4 w-4", isFetching && "animate-spin")} />
            Refresh
          </Button>
        }
      />
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <StatCard label="Processed today" value={stats.total} icon={Mail} />
          <StatCard label="High priority" value={stats.high} icon={TriangleAlert} />
          <StatCard label="Meetings created" value={stats.meetings} icon={Calendar} />
          <StatCard label="Tasks created" value={stats.tasks} icon={CheckSquare} />
          <StatCard
            label="Replies drafted"
            value={stats.replies}
            icon={MessageSquareReply}
            hint="Awaiting review"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <Card className="border-border/70 shadow-none lg:col-span-2">
            <CardHeader>
              <CardTitle className="text-sm font-semibold">By category</CardTitle>
            </CardHeader>
            <CardContent>
              {byCategory.length === 0 ? (
                <EmptyBlock label="No emails yet" />
              ) : (
                <CategoryDonut data={byCategory} total={emails.length} />
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 shadow-none lg:col-span-3">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold">Recent activity</CardTitle>
              <Link
                to="/emails"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              {recent.length === 0 ? (
                <div className="p-6">
                  <EmptyBlock label="No emails processed yet" icon={Inbox} />
                </div>
              ) : (
                <ul className="divide-y divide-border">
                  {recent.map((e) => (
                    <ActivityRow key={e.id} email={e} />
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ActivityRow({ email }: { email: EmailRecord }) {
  return (
    <li className="flex items-start justify-between gap-4 px-4 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-medium text-foreground">{email.subject}</p>
        </div>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">{email.sender}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <CategoryBadge category={email.category} />
        <PriorityBadge priority={email.priority} />
        <span className="w-24 shrink-0 text-right text-xs text-muted-foreground">
          {formatDistanceToNow(new Date(email.timestamp), { addSuffix: true })}
        </span>
      </div>
    </li>
  );
}

function EmptyBlock({
  label,
  icon: Icon = Inbox,
}: {
  label: string;
  icon?: typeof Inbox;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-10 text-center">
      <Icon className="h-6 w-6 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

function CategoryDonut({
  data,
  total,
}: {
  data: { name: string; key: Category; value: number }[];
  total: number;
}) {
  const size = 200;
  const stroke = 28;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const sum = data.reduce((s, d) => s + d.value, 0) || 1;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--muted)"
            strokeWidth={stroke}
          />
          {data.map((d) => {
            const len = (d.value / sum) * c;
            const dash = `${len} ${c - len}`;
            const dashOffset = -offset;
            offset += len;
            return (
              <circle
                key={d.key}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={CATEGORY_COLORS[d.key]}
                strokeWidth={stroke}
                strokeDasharray={dash}
                strokeDashoffset={dashOffset}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tracking-tight text-foreground">
            {total}
          </span>
          <span className="text-xs text-muted-foreground">Total</span>
        </div>
      </div>
      <ul className="grid w-full grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
        {data.map((d) => (
          <li key={d.key} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-muted-foreground">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[d.key] }}
              />
              {d.name}
            </span>
            <span className="font-medium text-foreground">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
