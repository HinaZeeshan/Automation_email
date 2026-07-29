import { createFileRoute } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import {
  Calendar,
  CheckCircle2,
  CheckSquare,
  MessageSquareReply,
  X,
  RefreshCw,
  TriangleAlert,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { CategoryBadge, PriorityBadge } from "@/components/badges";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { dataSource, type EmailRecord } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const emailsQuery = queryOptions({
  queryKey: ["emails"],
  queryFn: () => dataSource.listEmails(),
});

export const Route = createFileRoute("/pending")({
  head: () => ({
    meta: [
      { title: "Pending Actions · AI Email Executive Assistant" },
      {
        name: "description",
        content:
          "Drafted replies, scheduled meetings, and tasks from the AI assistant awaiting human review.",
      },
      { property: "og:title", content: "Pending Actions · AI Email Executive Assistant" },
      {
        property: "og:description",
        content: "Assistant-generated items awaiting human review.",
      },
    ],
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(emailsQuery);
    } catch (error) {
      console.error("Loader failed to prefetch emails for Pending:", error);
    }
  },
  component: Pending,
});

type Status = "pending" | "reviewed" | "dismissed";

function Pending() {
  const { data: emails, isLoading, isError, error, refetch, isFetching } = useQuery(emailsQuery);
  const [status, setStatus] = useState<Record<string, Status>>({});

  const setItem = (id: string, s: Status) =>
    setStatus((prev) => ({ ...prev, [id]: s }));

  const groups = useMemo(() => {
    if (!emails) return { replies: [], meetings: [], tasks: [] };
    const replies = emails.filter((e) => e.category === "needs_reply");
    const meetings = emails.filter((e) => e.category === "meeting_request");
    const tasks = emails.filter((e) => e.category === "actionable_task");
    return { replies, meetings, tasks };
  }, [emails]);

  const pendingCount = (list: EmailRecord[]) =>
    list.filter((e) => (status[e.id] ?? "pending") === "pending").length;

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Pending Actions"
          description="Assistant-generated items awaiting your review before they go out."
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
            <p className="text-sm text-muted-foreground font-medium">Fetching pending items...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !emails) {
    return (
      <div>
        <PageHeader
          title="Pending Actions"
          description="Assistant-generated items awaiting your review before they go out."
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
                <h3 className="text-base font-semibold text-foreground">Failed to load pending items</h3>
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

  return (
    <div>
      <PageHeader
        title="Pending Actions"
        description="Assistant-generated items awaiting your review before they go out."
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
      <div className="p-6">
        <Tabs defaultValue="replies">
          <TabsList>
            <TabsTrigger value="replies" className="gap-2">
              <MessageSquareReply className="h-4 w-4" />
              Drafted replies
              <Count n={pendingCount(groups.replies)} />
            </TabsTrigger>
            <TabsTrigger value="meetings" className="gap-2">
              <Calendar className="h-4 w-4" />
              Meetings
              <Count n={pendingCount(groups.meetings)} />
            </TabsTrigger>
            <TabsTrigger value="tasks" className="gap-2">
              <CheckSquare className="h-4 w-4" />
              Tasks
              <Count n={pendingCount(groups.tasks)} />
            </TabsTrigger>
          </TabsList>

          <TabsContent value="replies" className="mt-4">
            <ItemList
              items={groups.replies}
              status={status}
              onSet={setItem}
              emptyLabel="No drafted replies awaiting review."
              headline={(e) => `Draft reply to ${e.sender}`}
            />
          </TabsContent>
          <TabsContent value="meetings" className="mt-4">
            <ItemList
              items={groups.meetings}
              status={status}
              onSet={setItem}
              emptyLabel="No meetings pending confirmation."
              headline={(e) => `Meeting proposed with ${e.sender}`}
            />
          </TabsContent>
          <TabsContent value="tasks" className="mt-4">
            <ItemList
              items={groups.tasks}
              status={status}
              onSet={setItem}
              emptyLabel="No open tasks."
              headline={(e) => `Task from ${e.sender}`}
            />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function Count({ n }: { n: number }) {
  return (
    <span
      className={cn(
        "ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-semibold",
        n > 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
      )}
    >
      {n}
    </span>
  );
}

function ItemList({
  items,
  status,
  onSet,
  emptyLabel,
  headline,
}: {
  items: EmailRecord[];
  status: Record<string, "pending" | "reviewed" | "dismissed">;
  onSet: (id: string, s: "pending" | "reviewed" | "dismissed") => void;
  emptyLabel: string;
  headline: (e: EmailRecord) => string;
}) {
  if (items.length === 0) {
    return (
      <Card className="border-border/70 shadow-none">
        <CardContent className="flex flex-col items-center justify-center gap-2 py-10 text-center">
          <CheckCircle2 className="h-6 w-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{emptyLabel}</p>
        </CardContent>
      </Card>
    );
  }
  return (
    <div className="grid gap-3">
      {items.map((e) => {
        const s = status[e.id] ?? "pending";
        return (
          <Card
            key={e.id}
            className={cn(
              "border-border/70 shadow-none transition-opacity",
              s !== "pending" && "opacity-60"
            )}
          >
            <CardHeader className="flex flex-row items-start justify-between space-y-0 pb-2">
              <div className="min-w-0">
                <CardTitle className="text-sm font-semibold">{headline(e)}</CardTitle>
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  Re: {e.subject}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <CategoryBadge category={e.category} />
                <PriorityBadge priority={e.priority} />
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-foreground">{e.summary}</p>
              <div className="flex items-center justify-between gap-2 border-t border-border pt-3">
                <span className="text-xs text-muted-foreground">
                  Received {formatDistanceToNow(new Date(e.timestamp), { addSuffix: true })} ·{" "}
                  {format(new Date(e.timestamp), "PPp")}
                </span>
                {s === "pending" ? (
                  <div className="flex items-center gap-2">
                    <Button variant="ghost" size="sm" onClick={() => onSet(e.id, "dismissed")}>
                      <X className="mr-1 h-3.5 w-3.5" />
                      Dismiss
                    </Button>
                    <Button size="sm" onClick={() => onSet(e.id, "reviewed")}>
                      <CheckCircle2 className="mr-1 h-3.5 w-3.5" />
                      Mark reviewed
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium capitalize text-muted-foreground">
                      {s}
                    </span>
                    <Button variant="ghost" size="sm" onClick={() => onSet(e.id, "pending")}>
                      Undo
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}