import type { recentActivity } from "@/server/audit";
import { When } from "./when";

export function ActivityList({ entries }: { entries: Awaited<ReturnType<typeof recentActivity>> }) {
  return (
    <ul className="space-y-3 text-copy" aria-label="Activity">
      {entries.map((entry) => (
        <li key={entry.id} className="flex flex-wrap justify-between gap-x-6">
          <span className="min-w-0 break-words">
            <strong className="font-semibold">{entry.actorName}</strong>: {entry.action}
          </span>
          <span className="text-small text-muted">
            <When at={entry.createdAt} />
          </span>
        </li>
      ))}
    </ul>
  );
}
