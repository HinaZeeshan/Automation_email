import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, queryOptions } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { formatDistanceToNow, format } from "date-fns";
import { ArrowUpDown, Search, Users, RefreshCw, TriangleAlert } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { CategoryBadge } from "@/components/badges";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { dataSource, type ContactRecord } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

const contactsQuery = queryOptions({
  queryKey: ["contacts"],
  queryFn: () => dataSource.listContacts(),
});

export const Route = createFileRoute("/contacts")({
  head: () => ({
    meta: [
      { title: "Contacts · AI Email Executive Assistant" },
      {
        name: "description",
        content: "Contacts and CRM synced from your AI email assistant, sorted by recency.",
      },
      { property: "og:title", content: "Contacts · AI Email Executive Assistant" },
      {
        property: "og:description",
        content: "Contacts synced from your AI email assistant.",
      },
    ],
  }),
  loader: async ({ context }) => {
    try {
      await context.queryClient.ensureQueryData(contactsQuery);
    } catch (error) {
      console.error("Loader failed to prefetch contacts:", error);
    }
  },
  component: Contacts,
});

type SortKey = "email" | "lastSubject" | "lastCategory" | "lastContact";

function Contacts() {
  const { data: contacts, isLoading, isError, error, refetch, isFetching } = useQuery(contactsQuery);
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("lastContact");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

  if (isLoading) {
    return (
      <div>
        <PageHeader
          title="Contacts"
          description="People the assistant has corresponded with, sorted by most recent contact."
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
            <p className="text-sm text-muted-foreground font-medium">Fetching live contacts...</p>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !contacts) {
    return (
      <div>
        <PageHeader
          title="Contacts"
          description="People the assistant has corresponded with, sorted by most recent contact."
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
                <h3 className="text-base font-semibold text-foreground">Failed to load contacts</h3>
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

  const filtered = useMemo(() => {
    if (!contacts) return [];
    const query = q.trim().toLowerCase();
    const list = query
      ? contacts.filter((c) =>
          `${c.email} ${c.lastSubject}`.toLowerCase().includes(query)
        )
      : contacts;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      if (sortKey === "lastContact")
        return (
          (new Date(a.lastContact).getTime() - new Date(b.lastContact).getTime()) * dir
        );
      return String(a[sortKey]).localeCompare(String(b[sortKey])) * dir;
    });
  }, [contacts, q, sortKey, sortDir]);

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir(k === "lastContact" ? "desc" : "asc");
    }
  };

  return (
    <div>
      <PageHeader
        title="Contacts"
        description="People the assistant has corresponded with, sorted by most recent contact."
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
        <Card className="border-border/70 shadow-none">
          <CardContent className="p-3">
            <div className="relative max-w-md">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search contacts…"
                className="pl-8"
              />
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-border/70 p-0 shadow-none">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border bg-muted/40 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <tr>
                  <Th onClick={() => toggleSort("email")} active={sortKey === "email"}>
                    Contact
                  </Th>
                  <Th
                    onClick={() => toggleSort("lastSubject")}
                    active={sortKey === "lastSubject"}
                  >
                    Last subject
                  </Th>
                  <Th
                    onClick={() => toggleSort("lastCategory")}
                    active={sortKey === "lastCategory"}
                  >
                    Last category
                  </Th>
                  <Th
                    onClick={() => toggleSort("lastContact")}
                    active={sortKey === "lastContact"}
                  >
                    Last contact
                  </Th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-3 py-12 text-center text-sm text-muted-foreground"
                    >
                      <div className="flex flex-col items-center gap-2">
                        <Users className="h-6 w-6 text-muted-foreground" />
                        <span>No contacts to show.</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => <ContactRow key={c.email} contact={c} />)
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

function ContactRow({ contact }: { contact: ContactRecord }) {
  return (
    <tr className="border-b border-border/60 hover:bg-muted/40">
      <td className="px-3 py-2">
        <Link
          to="/emails"
          search={{
            q: "",
            sender: contact.email,
            categories: "",
            priority: "",
            from: "",
            to: "",
          }}
          className="font-medium text-foreground hover:underline"
        >
          {contact.email}
        </Link>
      </td>
      <td className="max-w-[380px] truncate px-3 py-2 text-foreground">
        {contact.lastSubject}
      </td>
      <td className="px-3 py-2">
        <CategoryBadge category={contact.lastCategory} />
      </td>
      <td className="whitespace-nowrap px-3 py-2 text-xs text-muted-foreground">
        <span title={format(new Date(contact.lastContact), "PPpp")}>
          {formatDistanceToNow(new Date(contact.lastContact), { addSuffix: true })}
        </span>
      </td>
    </tr>
  );
}