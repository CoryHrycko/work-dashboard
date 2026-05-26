import { useState, useMemo } from "react";
import { useConfig } from "../../hooks/useConfig";
import { useAllPullRequests } from "../../hooks/useGithub";
import { useLocalStorage } from "../../hooks/useLocalStorage";
import { mergePullRequest } from "../../services/github";
import type { PullRequest, PRFilterState, PRState } from "../../types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getPRState(pr: PullRequest): PRState {
  if (pr.merged) return "merged";
  if (pr.state === "closed") return "closed";
  return "open";
}

function matchesFilter(pr: PullRequest, filter: PRFilterState): boolean {
  // Search
  if (filter.search) {
    const search = filter.search.toLowerCase();
    const matches =
      pr.title.toLowerCase().includes(search) ||
      pr.author.toLowerCase().includes(search) ||
      pr.number.toString().includes(search);
    if (!matches) return false;
  }

  // State
  if (filter.states.length > 0) {
    const prState = getPRState(pr);
    if (!filter.states.includes(prState)) return false;
  }

  // Author
  if (filter.authors.length > 0) {
    if (!filter.authors.includes(pr.author)) return false;
  }

  // Labels
  if (filter.labels.length > 0) {
    const hasLabel = filter.labels.some((label) => pr.labels.includes(label));
    if (!hasLabel) return false;
  }

  // Date range
  if (filter.dateFrom) {
    if (pr.createdAt < filter.dateFrom) return false;
  }
  if (filter.dateTo) {
    // Include full day
    const dateToEnd = new Date(filter.dateTo);
    dateToEnd.setHours(23, 59, 59, 999);
    if (pr.createdAt > dateToEnd.toISOString()) return false;
  }

  return true;
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function reviewDecisionBadge(
  decision: string | null,
  isDraft: boolean
): { label: string; className: string } {
  if (isDraft) return { label: "Draft", className: "bg-hoopla-card-a text-hoopla-gray-light" };
  switch (decision) {
    case "APPROVED":
      return { label: "Approved", className: "bg-hoopla-green/20 text-hoopla-green" };
    case "CHANGES_REQUESTED":
      return { label: "Changes Requested", className: "bg-red-500/20 text-red-400" };
    case "REVIEW_REQUIRED":
      return { label: "Review Required", className: "bg-hoopla-amber/20 text-hoopla-amber" };
    default:
      return { label: "Pending", className: "bg-hoopla-card-a text-hoopla-gray-light" };
  }
}

// ---------------------------------------------------------------------------
// FilterBar
// ---------------------------------------------------------------------------

interface FilterBarProps {
  filter: PRFilterState;
  onChange: (filter: PRFilterState) => void;
  allAuthors: string[];
  allLabels: string[];
  resultCount: number;
}

function FilterBar({ filter, onChange, allAuthors, allLabels, resultCount }: FilterBarProps) {
  const stateOptions: PRState[] = ["open", "closed", "merged"];

  function toggleState(state: PRState) {
    const newStates = filter.states.includes(state)
      ? filter.states.filter((s) => s !== state)
      : [...filter.states, state];
    onChange({ ...filter, states: newStates });
  }

  function toggleAuthor(author: string) {
    const newAuthors = filter.authors.includes(author)
      ? filter.authors.filter((a) => a !== author)
      : [...filter.authors, author];
    onChange({ ...filter, authors: newAuthors });
  }

  function toggleLabel(label: string) {
    const newLabels = filter.labels.includes(label)
      ? filter.labels.filter((l) => l !== label)
      : [...filter.labels, label];
    onChange({ ...filter, labels: newLabels });
  }

  function clearFilters() {
    onChange({
      search: "",
      states: [],
      authors: [],
      labels: [],
      dateFrom: null,
      dateTo: null,
    });
  }

  const hasFilters =
    filter.search ||
    filter.states.length > 0 ||
    filter.authors.length > 0 ||
    filter.labels.length > 0 ||
    filter.dateFrom ||
    filter.dateTo;

  return (
    <div className="px-6 py-4 bg-hoopla-card-a/50 border-b border-hoopla-card-a space-y-3">
      {/* Search bar */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-hoopla-gray-light pointer-events-none"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="text"
            placeholder="Search by title, author, or PR#..."
            value={filter.search}
            onChange={(e) => onChange({ ...filter, search: e.target.value })}
            className="w-full pl-10 pr-4 py-2 bg-hoopla-card-b border border-white/10 rounded-md text-sm text-hoopla-white placeholder-hoopla-gray-light focus:outline-none focus:border-hoopla-blue/50"
          />
        </div>
        {hasFilters && (
          <button
            onClick={clearFilters}
            className="px-3 py-2 text-xs text-hoopla-gray-light hover:text-hoopla-white bg-hoopla-card-b hover:bg-hoopla-card-a border border-white/10 rounded-md transition-colors"
          >
            Clear filters
          </button>
        )}
        <div className="text-xs text-hoopla-gray-light">
          {resultCount} {resultCount === 1 ? "result" : "results"}
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap items-center gap-2">
        {/* State filters */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-hoopla-gray-light">State:</span>
          {stateOptions.map((state) => (
            <button
              key={state}
              onClick={() => toggleState(state)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                filter.states.includes(state)
                  ? "bg-hoopla-blue/20 border-hoopla-blue text-hoopla-blue"
                  : "bg-hoopla-card-b border-white/10 text-hoopla-gray-light hover:bg-hoopla-card-a"
              }`}
            >
              {state.charAt(0).toUpperCase() + state.slice(1)}
            </button>
          ))}
        </div>

        {/* Author filter dropdown */}
        {allAuthors.length > 0 && (
          <div className="relative group">
            <button className="px-2.5 py-1 rounded-full text-xs font-medium border bg-hoopla-card-b border-white/10 text-hoopla-gray-light hover:bg-hoopla-card-a transition-colors flex items-center gap-1">
              Author
              {filter.authors.length > 0 && (
                <span className="bg-hoopla-blue text-hoopla-white px-1.5 rounded-full text-[10px]">
                  {filter.authors.length}
                </span>
              )}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className="absolute top-full left-0 mt-1 bg-hoopla-card-a border border-white/10 rounded-md shadow-xl py-1 min-w-[160px] z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all max-h-64 overflow-y-auto">
              {allAuthors.map((author) => (
                <button
                  key={author}
                  onClick={() => toggleAuthor(author)}
                  className="w-full px-3 py-1.5 text-xs text-left hover:bg-hoopla-card-b transition-colors flex items-center gap-2"
                >
                  <input
                    type="checkbox"
                    checked={filter.authors.includes(author)}
                    readOnly
                    className="pointer-events-none"
                  />
                  <span className="text-hoopla-white">{author}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Label filter dropdown */}
        {allLabels.length > 0 && (
          <div className="relative group">
            <button className="px-2.5 py-1 rounded-full text-xs font-medium border bg-hoopla-card-b border-white/10 text-hoopla-gray-light hover:bg-hoopla-card-a transition-colors flex items-center gap-1">
              Label
              {filter.labels.length > 0 && (
                <span className="bg-hoopla-blue text-hoopla-white px-1.5 rounded-full text-[10px]">
                  {filter.labels.length}
                </span>
              )}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3 h-3"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </button>
            <div className="absolute top-full left-0 mt-1 bg-hoopla-card-a border border-white/10 rounded-md shadow-xl py-1 min-w-[160px] z-10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all max-h-64 overflow-y-auto">
              {allLabels.map((label) => (
                <button
                  key={label}
                  onClick={() => toggleLabel(label)}
                  className="w-full px-3 py-1.5 text-xs text-left hover:bg-hoopla-card-b transition-colors flex items-center gap-2"
                >
                  <input
                    type="checkbox"
                    checked={filter.labels.includes(label)}
                    readOnly
                    className="pointer-events-none"
                  />
                  <span className="text-hoopla-white">{label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Date range */}
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-hoopla-gray-light">Created:</span>
          <input
            type="date"
            value={filter.dateFrom ?? ""}
            onChange={(e) =>
              onChange({ ...filter, dateFrom: e.target.value || null })
            }
            className="px-2.5 py-1 bg-hoopla-card-b border border-white/10 rounded text-xs text-hoopla-white focus:outline-none focus:border-hoopla-blue/50"
          />
          <span className="text-xs text-hoopla-gray-light">to</span>
          <input
            type="date"
            value={filter.dateTo ?? ""}
            onChange={(e) =>
              onChange({ ...filter, dateTo: e.target.value || null })
            }
            className="px-2.5 py-1 bg-hoopla-card-b border border-white/10 rounded text-xs text-hoopla-white focus:outline-none focus:border-hoopla-blue/50"
          />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------

function SkeletonRow() {
  return (
    <tr className="border-b border-white/5 animate-pulse">
      <td className="px-4 py-3">
        <div className="h-3 w-10 bg-hoopla-card-b rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="h-3 w-64 bg-hoopla-card-b rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="h-3 w-20 bg-hoopla-card-b rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="h-5 w-12 bg-hoopla-card-b rounded-full" />
      </td>
      <td className="px-4 py-3">
        <div className="h-5 w-24 bg-hoopla-card-b rounded-full" />
      </td>
      <td className="px-4 py-3">
        <div className="h-3 w-16 bg-hoopla-card-b rounded" />
      </td>
      <td className="px-4 py-3">
        <div className="flex gap-2">
          <div className="h-6 w-14 bg-hoopla-card-b rounded" />
          <div className="h-6 w-20 bg-hoopla-card-b rounded" />
        </div>
      </td>
    </tr>
  );
}

// ---------------------------------------------------------------------------
// PR Row
// ---------------------------------------------------------------------------

interface PRRowProps {
  pr: PullRequest;
  config: ReturnType<typeof useConfig>["config"];
}

function PRRow({ pr, config }: PRRowProps) {
  const [merging, setMerging] = useState(false);
  const [mergeResult, setMergeResult] = useState<{ success: boolean; message: string } | null>(null);
  const [showOverrideConfirm, setShowOverrideConfirm] = useState(false);

  async function handleMerge(adminOverride: boolean) {
    setMerging(true);
    setMergeResult(null);
    try {
      const result = await mergePullRequest(config, pr.number, pr.title, adminOverride);
      setMergeResult({ success: true, message: result.message ?? "Merged" });
    } catch (err: unknown) {
      setMergeResult({
        success: false,
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setMerging(false);
      setShowOverrideConfirm(false);
    }
  }

  const badge = reviewDecisionBadge(pr.reviewDecision, pr.isDraft);

  return (
    <>
      <tr className="border-b border-white/5 hover:bg-hoopla-card-b/40 transition-colors group">
        {/* PR# */}
        <td className="px-4 py-3 shrink-0">
          <a
            href={pr.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-hoopla-gray-light hover:text-hoopla-white transition-colors"
          >
            #{pr.number}
          </a>
        </td>

        {/* Title */}
        <td className="px-4 py-3 max-w-xs">
          <a
            href={pr.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-hoopla-white hover:text-white transition-colors line-clamp-2"
            title={pr.title}
          >
            {pr.title}
          </a>
        </td>

        {/* Author */}
        <td className="px-4 py-3">
          <span className="text-sm text-hoopla-gray-light">{pr.author}</span>
        </td>

        {/* Draft badge */}
        <td className="px-4 py-3">
          {pr.isDraft && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-hoopla-card-a text-hoopla-gray-light font-medium">
              Draft
            </span>
          )}
        </td>

        {/* Review Status */}
        <td className="px-4 py-3">
          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${badge.className}`}>
            {badge.label}
          </span>
        </td>

        {/* Created */}
        <td className="px-4 py-3">
          <span className="text-xs text-hoopla-gray-light tabular-nums" title={pr.createdAt}>
            {timeAgo(pr.createdAt)}
          </span>
        </td>

        {/* Actions */}
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleMerge(false)}
              disabled={merging}
              className="text-xs px-2.5 py-1 rounded bg-green-600 hover:bg-green-700 text-white transition-colors disabled:opacity-40"
              title="Squash and merge"
            >
              {merging && !showOverrideConfirm ? "…" : "Squash"}
            </button>
            <button
              onClick={() => setShowOverrideConfirm(true)}
              disabled={merging}
              className="text-xs px-2.5 py-1 rounded bg-hoopla-orange hover:bg-hoopla-orange/80 text-hoopla-bg transition-colors disabled:opacity-40"
              title="Override requirements and squash merge"
            >
              ⚡ Override
            </button>
          </div>
        </td>
      </tr>

      {/* Override confirm row */}
      {showOverrideConfirm && (
        <tr className="border-b border-orange-500/20">
          <td colSpan={7} className="px-4 py-2 bg-orange-500/5">
            <div className="flex items-center gap-3 text-xs text-hoopla-orange">
              <span>⚠️ Override required checks/reviews and force merge?</span>
              <button
                onClick={() => handleMerge(true)}
                disabled={merging}
                className="px-2 py-0.5 bg-orange-600/30 hover:bg-orange-600/50 rounded border border-orange-500/40 disabled:opacity-40"
              >
                {merging ? "Merging…" : "Confirm"}
              </button>
              <button
                onClick={() => setShowOverrideConfirm(false)}
                className="px-2 py-0.5 bg-hoopla-card-a hover:bg-hoopla-card-b rounded"
              >
                Cancel
              </button>
            </div>
          </td>
        </tr>
      )}

      {/* Merge result row */}
      {mergeResult && (
        <tr className="border-b border-white/5">
          <td colSpan={7} className="px-4 py-1.5">
            <div
              className={`flex items-center gap-2 text-xs rounded px-2 py-1 ${
                mergeResult.success
                  ? "bg-green-500/10 text-green-400"
                  : "bg-red-500/10 text-red-400"
              }`}
            >
              <span>{mergeResult.message}</span>
              <button
                onClick={() => setMergeResult(null)}
                className="ml-auto opacity-60 hover:opacity-100"
              >
                ✕
              </button>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function PullRequestsPage() {
  const { config } = useConfig();
  const { data: prs, isLoading, isError, error, refetch } = useAllPullRequests(config);

  const [filter, setFilter] = useLocalStorage<PRFilterState>("pr-filters", {
    search: "",
    states: ["open"],  // Default to open only
    authors: [],
    labels: [],
    dateFrom: null,
    dateTo: null,
  });

  // Extract unique authors and labels from all PRs
  const { allAuthors, allLabels } = useMemo(() => {
    if (!prs) return { allAuthors: [], allLabels: [] };
    const authors = new Set<string>();
    const labels = new Set<string>();
    prs.forEach((pr) => {
      authors.add(pr.author);
      pr.labels.forEach((label) => labels.add(label));
    });
    return {
      allAuthors: Array.from(authors).sort(),
      allLabels: Array.from(labels).sort(),
    };
  }, [prs]);

  // Apply filters
  const filteredPRs = useMemo(() => {
    if (!prs) return [];
    return prs.filter((pr) => matchesFilter(pr, filter));
  }, [prs, filter]);

  return (
    <div className="flex flex-col h-full">
      {/* Header bar */}
      <div className="flex items-center justify-between px-6 py-3 bg-hoopla-card-a border-b border-hoopla-card-a shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-base font-semibold text-hoopla-white">Pull Requests</h1>
          {!isLoading && prs && (
            <span className="text-xs text-hoopla-gray bg-hoopla-card-b border border-white/10 px-2 py-0.5 rounded-full">
              {filteredPRs.length} {filteredPRs.length !== prs.length ? `/ ${prs.length}` : ""}
            </span>
          )}
        </div>
        <button
          onClick={() => void refetch()}
          disabled={isLoading}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-hoopla-gray-light hover:text-hoopla-white hover:bg-hoopla-card-b transition-colors disabled:opacity-50 text-sm"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`w-4 h-4 shrink-0 ${isLoading ? "animate-spin" : ""}`}
          >
            <path d="M21 12a9 9 0 1 1-6.22-8.56" />
            <path d="M21 3v6h-6" />
          </svg>
          Refresh
        </button>
      </div>

      {/* FilterBar */}
      {!isError && !isLoading && prs && (
        <FilterBar
          filter={filter}
          onChange={setFilter}
          allAuthors={allAuthors}
          allLabels={allLabels}
          resultCount={filteredPRs.length}
        />
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto">
        {/* Error state */}
        {isError && (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <div className="text-red-400 text-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-10 h-10 mx-auto mb-3 opacity-60"
              >
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <p className="text-sm font-medium mb-1">Failed to load pull requests</p>
              <p className="text-xs text-red-400/70">
                {error instanceof Error ? error.message : String(error)}
              </p>
            </div>
            <button
              onClick={() => void refetch()}
              className="px-4 py-2 rounded-md bg-hoopla-card-b hover:bg-hoopla-card-a text-hoopla-white text-sm transition-colors"
            >
              Try again
            </button>
          </div>
        )}

        {/* Table */}
        {!isError && (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 bg-hoopla-card-a z-10">
              <tr className="border-b border-white/10">
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-16">
                  PR#
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider">
                  Title
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-36">
                  Author
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-16">
                  Draft
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-40">
                  Review Status
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-28">
                  Created
                </th>
                <th className="px-4 py-2.5 text-left text-xs font-semibold text-hoopla-gray-light uppercase tracking-wider w-44">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {isLoading &&
                Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} />)}
              {!isLoading && prs && prs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-hoopla-gray-light text-sm italic">
                    No open pull requests
                  </td>
                </tr>
              )}
              {!isLoading && prs && prs.length > 0 && filteredPRs.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-16 text-center text-hoopla-gray-light text-sm italic">
                    No pull requests match your filters
                  </td>
                </tr>
              )}
              {!isLoading &&
                filteredPRs &&
                filteredPRs.map((pr) => <PRRow key={pr.id} pr={pr} config={config} />)}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
