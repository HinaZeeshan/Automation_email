import { cn } from "@/lib/utils";
import type { Category, Priority } from "@/lib/mock-data";
import { CATEGORY_LABELS } from "@/lib/mock-data";

const categoryStyles: Record<Category, string> = {
  meeting_request: "bg-blue-50 text-blue-700 ring-blue-200",
  actionable_task: "bg-violet-50 text-violet-700 ring-violet-200",
  needs_reply: "bg-amber-50 text-amber-800 ring-amber-200",
  fyi: "bg-slate-100 text-slate-600 ring-slate-200",
  spam: "bg-red-50 text-red-700 ring-red-200",
};

const priorityStyles: Record<Priority, string> = {
  high: "bg-red-50 text-red-700 ring-red-200",
  medium: "bg-amber-50 text-amber-800 ring-amber-200",
  low: "bg-slate-100 text-slate-600 ring-slate-200",
};

export function CategoryBadge({ category }: { category: Category }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
        categoryStyles[category]
      )}
    >
      {CATEGORY_LABELS[category]}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset",
        priorityStyles[priority]
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          priority === "high" && "bg-red-500",
          priority === "medium" && "bg-amber-500",
          priority === "low" && "bg-slate-400"
        )}
      />
      {priority}
    </span>
  );
}