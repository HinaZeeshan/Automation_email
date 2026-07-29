import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { ChevronDown, ChevronRight, Search, X, ArrowUpDown, RefreshCw, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { CategoryBadge, PriorityBadge } from "@/components/badges";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  PRIORITY_ORDER,
  dataSource,
  type Category,
  type EmailRecord,
  type Priority,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const emailsQuery = queryOptions({
  queryKey: ["emails"],
  queryFn: () => dataSource.listEmails(),
});

type EmailsSearch = {
  q: string;
  sender: string;
  categories: string;
  priority: string;
  from: string;
  to: string;
};

const str = (v: unknown) => (typeof v === "string" ? v : "");

export const Route = createFileRoute("/emails")({
  head: () => ({
    meta: [
      { title: "Email Log · AI Email Executive Assistant" },
      {
        name: "description",
        content: "Searchable, filterable log of every email processed by the AI assistant.",
      },
      { property: "og:title", content: "Email Log · AI Email Executive Assistant" },
      {
        property: "og:description",
        content: "Searchable, filterable log of every processed email.",
      },
    ],
  }),
  validateSearch: (raw: Record<string, unknown>): EmailsSearch => ({
    q: str(raw.q),
    sender: str(raw.sender),
    categories: str(raw.categories),
    priority: str(raw.priority),
    from: str(raw.from),
    to: str(raw.to),
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(emailsQuery);
    } catch (error) {
      console.error("Loader failed to prefetch emails for Email Log:", error);
    }
  },
  component: EmailLog,
});

type SortKey = "timestamp" | "sender" | "subject" | "category" | "priority";

function EmailLog() {
  const { data: emails, isLoading, isError, error, refetch, isFetching } = useQuery(emailsQuery);
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const selectedCategories = search.categories
    ? (search.categories.split(",").filter(Boolean) as Category[])
    : [];

  const [sortKey, setSortKey] = useState<SortKey>("timestamp");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const toggleCategory = (c: Category) => {
    const next = selectedCategories.includes(c)
      ? selectedCategories.filter((x) => x !== c)
      : [...selectedCategories, c];
    navigate({ search: (p: EmailsSearch) => ({ ...p, categories: next.join(",") }) });
  };

  const filtered = useMemo(() => {
    if (!emails) return [];
    const q = search.q.trim().toLowerCase();
    const senderQ = search.sender.trim().toLowerCase();
    const from = search.from ? new Date(search.from).getTime() : null;
    const to = search.to ? new Date(search.to).getTime() + 86_400_000 : null;
    const list = emails.filter((e) => {
      if (selectedCategories.length && !selectedCategories.includes(e.category)) return false;
      if (search.priority && e.priority !== search.priority) return false;
      if (senderQ && !e.sender.toLowerCase().includes(senderQ)) return false;
      if (q && !`${e.subject} ${e.sender} ${e.summary}`.toLowerCase().includes(q)) return false;
      const t = new Date(e.timestamp).getTime();
      if (from && t < from) return false;
      if (to && t > to) return false;
      return true;
    });
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "timestamp")
        return (new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()) * dir;
      const av = String(a[sortKey]);
      const bv = String(b[sortKey]);
      return av.localeCompare(bv) * dir;
    });
  }, [emails, search, selectedCategories, sortKey, sortDir]);

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Email Log"
          description="Every email the assistant has processed. Filter, sort, and expand for AI summaries."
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
            <p className="text-sm text-muted-foreground font-medium">Fetching live emails...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !emails) {
    return (
      <div>
        <PageHeader
          title="Email Log"
          description="Every email the assistant has processed. Filter, sort, and expand for AI summaries."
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
                <h3 className="text-base font-semibold text-foreground">Failed to load emails</h3>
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

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const hasFilters =
    !!search.q ||
    !!search.sender ||
    !!search.priority ||
    selectedCategories.length > 0 ||
    !!search.from ||
    !!search.to;

  return (
    <div>
      <PageHeader
        title="Email Log"
        description="Every email the assistant has processed. Filter, sort, and expand for AI summaries."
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
      <div className="space-y-4 p-6">
        {search.sender ? (
          <div className="flex items-center gap-2 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Filtered by sender:</span>
            <span className="font-medium">{search.sender}</span>
            <button
              onClick={() => navigate({ search: (p: EmailsSearch) => ({ ...p, sender: "" }) })}
              className="ml-auto inline-flex h-6 items-center gap-1 rounded px-2 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3 w-3" /> Clear
            </button>
          </div>
        ) : null}

        <Card className="border-border/70 shadow-none">
          <CardContent className="flex flex-wrap items-center gap-2 p-3">
            <div className="relative min-w-[220px] flex-1">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={search.q}
                onChange={(e) =>
                  navigate({ search: (p: EmailsSearch) => ({ ...p, q: e.target.value }) })
                }
                placeholder="Search subject, sender, or summary…"
                className="pl-8"
              />
            </div>

            <Select
              value={search.priority || "all"}
              onValueChange={(v) =>
                navigate({ search: (p: EmailsSearch) => ({ ...p, priority: v === "all" ? "" : v }) })
              }
            >
              <SelectTrigger className="w-[140px]">
                <SelectValue placeholder="Priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All priorities</SelectItem>
                {PRIORITY_ORDER.map((p) => (
                  <SelectItem key={p} value={p} className="capitalize">
                    {p}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              type="date"
              value={search.from}
              onChange={(e) =>
                navigate({ search: (p: EmailsSearch) => ({ ...p, from: e.target.value }) })
              }
              className="w-[150px]"
            />
            <Input
              type="date"
              value={search.to}
              onChange={(e) => navigate({ search: (p: EmailsSearch) => ({ ...p, to: e.target.value }) })}
              className="w-[150px]"
            />

            {hasFilters ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  navigate({
                    search: {
                      q: "",
                      sender: "",
                      categories: "",
                      priority: "",
                      from: "",
                      to: "",
                    },
                  })
                }
              >
                Reset
              </Button>
            ) : null}

            <div className="flex w-full flex-wrap items-center gap-1.5 border-t border-border pt-2">
              <span className="mr-1 text-xs font-medium text-muted-foreground">
                Categories:
              </span>
              {CATEGORY_ORDER.map((c) => {
                const active = selectedCategories.includes(c);
                return (
                  <button
                    key={c}
                    onClick={() => toggleCategory(c)}
                    className={cn(
                      "rounded-md border px-2 py-0.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:bg-accent"
                    )}
                  >
                    {CATEGORY_LABELS[c]}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border/70 p-0 shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="w-8 px-3 py-2"></th>
                  <Th onClick={() => toggleSort("timestamp")} active={sortKey === "timestamp"}>
                    Time
                  </Th>
                  <Th onClick={() => toggleSort("sender")} active={sortKey === "sender"}>
                    Sender
                  </Th>
                  <Th onClick={() => toggleSort("subject")} active={sortKey === "subject"}>
                    Subject
                  </Th>
                  <Th onClick={() => toggleSort("category")} active={sortKey === "category"}>
                    Category
                  </Th>
                  <Th onClick={() => toggleSort("priority")} active={sortKey === "priority"}>
                    Priority
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-3 py-10 text-center text-sm text-muted-foreground">
                      No emails match the current filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((e) => (
                    <EmailRow
                      key={e.id}
                      email={e}
                      expanded={!!expanded[e.id]}
                      onToggle={() => setExpanded((s) => ({ ...s, [e.id]: !s[e.id] }))}
                    />
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}

function Th({
  children,
  onClick,
  active,
}: {
  children: React.ReactNode;
  onClick: () => void;
  active: boolean;
}) {
  return (
    <th className="px-3 py-2">
      <button
        onClick={onClick}
        className={cn(
          "inline-flex items-center gap-1 hover:text-foreground",
          active && "text-foreground"
        )}
      >
        {children}
        <ArrowUpDown className="h-3 w-3" />
      </button>
    </th>
  );
}

function EmailRow({
  email,
  expanded,
  onToggle,
}: {
  email: EmailRecord;
  expanded: boolean;
  onToggle: () => void;
}) {
  return (
    <>
      <tr
        className="cursor-pointer border-b border-border/60 hover:bg-muted/40"
        onClick={onToggle}
      >
        <td className="px-3 py-2 text-muted-foreground">
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </td>
        <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
          <span title={format(new Date(email.timestamp), "PPpp")}>
            {formatDistanceToNow(new Date(email.timestamp), { addSuffix: true })}
          </span>
        </td>
        <td className="whitespace-nowrap px-3 py-2 text-foreground">
          <Link
            to="/emails"
            search={(p: EmailsSearch) => ({ ...p, sender: email.sender })}
            onClick={(e) => e.stopPropagation()}
            className="hover:underline"
          >
            {email.sender}
          </Link>
        </td>
        <td className="max-w-[420px] truncate px-3 py-2 font-medium text-foreground">
          {email.subject}
        </td>
        <td className="px-3 py-2">
          <CategoryBadge category={email.category} />
        </td>
        <td className="px-3 py-2">
          <PriorityBadge priority={email.priority} />
        </td>
      </tr>
      {expanded ? (
        <tr className="border-b border-border/60 bg-muted/30">
          <td></td>
          <td colSpan={5} className="px-3 py-3">
            <div className="grid gap-2 text-sm">
              <div>
                <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                  AI summary
                </span>
                <p className="mt-1 text-foreground">{email.summary}</p>
              </div>
              <div className="text-xs text-muted-foreground">
                Action taken:{" "}
                <span className="font-medium text-foreground">
                  {CATEGORY_LABELS[email.category]}
                </span>{" "}
                · Received {format(new Date(email.timestamp), "PPpp")}
              </div>
            </div>
          </td>
        </tr>
      ) : null}
    </>
  );
}