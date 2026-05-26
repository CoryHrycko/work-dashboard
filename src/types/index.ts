// === Jira Types ===

export interface JiraSprint {
  id: number;
  name: string;
  state: 'active' | 'closed' | 'future';
  boardId?: number;
  startDate?: string;
  endDate?: string;
}

/** One sprint entry from `GET /rest/agile/1.0/board/{boardId}/sprint`. */
export interface JiraSprintItem {
  id: number;
  name: string;
  state: 'active' | 'closed' | 'future';
  startDate?: string;
  endDate?: string;
  originBoardId: number;
}

/** Shape of the Agile API paginated sprint list response. */
export interface JiraActiveSprintResponse {
  maxResults: number;
  startAt: number;
  isLast: boolean;
  values: JiraSprintItem[];
}

export interface JiraTransition {
  id: string;
  name: string;
  to: { name: string; statusCategory: { key: string } };
}

export interface JiraTicket {
  key: string;
  summary: string;
  status: string;
  statusCategory: "new" | "indeterminate" | "done";
  priority: string;
  assignee: string | null;
  project: string;
  projectKey: string;
  issueType: string;
  updated: string;
  url: string;
  storyPoints: number | null;
  reviewers: string[];
  sprint?: JiraSprint | null;
  epic?: { key: string; name: string } | null;
}

export interface JiraComment {
  id: string;
  author: string;
  body: string;
  created: string;
  issueKey: string;
  issueSummary: string;
}

export interface MentionComment {
  id: string;
  author: string;
  body: string;
  created: string;
  issueKey: string;
  issueSummary: string;
  issueUrl: string;
}

export interface JiraFixVersion {
  id: string;
  name: string;
  description?: string;
  releaseDate?: string;
  released: boolean;
  archived?: boolean;
  projectKey: string;
}

export interface JiraBoardItem {
  key: string;
  summary: string;
  status: string;
  priority: string;
  assignee: string | null;
  labels: string[];
  dueDate: string | null;
  url: string;
}

export interface JiraEpic {
  key: string;
  summary: string;
  status: string;
  statusCategory: "new" | "indeterminate" | "done";
  priority: string;
  projectKey: string;
  projectName: string;
  dueDate: string | null;
  startDate: string | null;
  url: string;
}

export interface JiraRoadmapIssue {
  id: string;
  key: string;
  fields: {
    summary: string;
    status: { name: string; statusCategory: { colorName: string } };
    issuetype: { name: string; iconUrl: string };
    project: { key: string; name: string };
    duedate: string | null;
    customfield_10015: string | null; // baseline start
    customfield_10022: string | null; // target start
    customfield_10023: string | null; // target end
    customfield_10017: string | null; // color
    customfield_10019: string | null; // rank
    parent?: { key: string; fields: { summary: string } } | null;
  };
}

// === GitHub Types ===

export interface PullRequest {
  id: number;
  number: number;
  title: string;
  state: string;
  author: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  isDraft: boolean;
  reviewDecision: string | null;
  reviews: PullRequestReview[];
  requestedReviewers: string[];
  checksStatus: "pending" | "success" | "failure" | null;
  headRef: string;
  baseRef: string;
  headSha: string;
  ciStatus?: "pass" | "fail" | "pending" | "none";
  approvalCount?: number;
  labels: string[];
  merged: boolean;
  mergedAt: string | null;
}

export interface PullRequestReview {
  author: string;
  state: "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "PENDING";
  submittedAt: string;
}

// === Slack Types ===

export interface SlackMessage {
  ts: string;
  user: string;
  userName: string;
  text: string;
  channel: string;
  channelName: string;
  threadTs?: string;
  replyCount?: number;
  url?: string;
}

export interface SlackDMChannel {
  id: string;
  user: string;        // the other person's Slack user ID
  is_im: boolean;
  priority: number;
  userName?: string;   // resolved display name, enriched in hook
}

export interface DMConversation {
  channel: SlackDMChannel;
  messages: SlackMessage[];
}

// === Calendar Types ===

export interface CalendarEvent {
  id: string;
  subject: string;
  start: string;
  end: string;
  isAllDay: boolean;
  location?: string;
  organizer: string;
  joinUrl?: string;
  responseStatus: "accepted" | "tentative" | "declined" | "none";
}


// === Deployment Types ===

export interface DeploymentDependency {
  versionName: string;
  projectKey: string;
  openIssues: number;
  totalIssues: number;
  /** Derived from issue statuses in that version. */
  readiness: "ready" | "in-progress" | "not-started";
}

export interface DeploymentEvent {
  version: string;
  hooplaVersion: string;
  aiipVersion: string;
  targetEnvironment: "staging" | "production";
  scheduledDate: string | null;
  status: "planning" | "ready" | "in-progress" | "deployed";
  checklist: DeploymentChecklistItem[];
  relatedTickets: JiraTicket[];
  url?: string;
  aiipUrl?: string;
}

export interface DeploymentChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  category: "pre-merge" | "merge" | "verify" | "notify";
}

// === RAID Types ===

export interface RaidItem {
  key: string;
  summary: string;
  type: "Risk" | "Action" | "Issue" | "Decision";
  status: string;
  assignee: string | null;
  priority: string;
  url: string;
}

// === Team Board Types ===

export interface TeamBoardMemberError {
  member: string;
  reason: unknown;
}

export interface TeamBoardResult {
  board: Map<string, JiraTicket[]>;
  errors: TeamBoardMemberError[];
}

// === Agent Status Types ===

export interface AgentTaskHistory {
  task: string
  completedAt: string // ISO string
}

export interface AgentStatus {
  status: 'Ready To Rock' | 'Summoned'
  activeTasks: string[]
  history: AgentTaskHistory[]
}

export type AgentStatusMap = Record<string, AgentStatus>

// === Mentions Types ===

export interface JiraIssue {
  key: string;
  fields: {
    summary: string;
    status: { name: string };
    assignee: { displayName: string } | null;
    priority: { name: string };
    updated: string;
    issuetype: { name: string };
    project: { key: string; name: string };
  };
}

export interface MentionItem {
  id: string
  source: 'jira' | 'slack'
  type: 'mention' | 'comment' | 'dm' | 'thread' | 'watched'
  subject: string        // ticket summary or DM partner name
  snippet: string        // first 100 chars of content
  author: string
  timestamp: string      // ISO for Jira, unix ts string for Slack
  read: boolean
  url?: string           // deep link
  raw: MentionComment | JiraComment | SlackMessage | DMConversation | JiraIssue
}

// === Config Types ===

export interface AppConfig {
  jira: {
    baseUrl: string;
    email: string;
    apiToken: string;
    atlassianAccountId: string;
    hooplaProjectKey: string;
    aiipProjectKey: string;
    hooplaBoardId: string;
    hooplaMaintenanceBoardId: string;
    aiipBoardId: string;
    raidBoardId: string;
    deploymentVersionPrefix: string;
  };
  github: {
    clientId: string;
    token: string;
    owner: string;
    repo: string;
    username: string;
  };
  slack: {
    clientId: string;
    clientSecret: string;
    token: string;
    teamName: string;
    hooplaChannelId: string;
    deployChannelId: string;
    codeReviewChannelId: string;
    userToken: string;
    userId: string;
  };
  outlook: {
    clientId: string;
    tenantId: string;
    accessToken: string;
    refreshToken: string;
  };
  general: {
    refreshIntervalMs: number;
    calendarNames: string;
  };
}

export const DEFAULT_CONFIG: AppConfig = {
  jira: {
    baseUrl: "",
    email: "",
    apiToken: "",
    atlassianAccountId: "",
    hooplaProjectKey: "",
    aiipProjectKey: "",
    hooplaBoardId: "",
    hooplaMaintenanceBoardId: "",
    aiipBoardId: "",
    raidBoardId: "",
    deploymentVersionPrefix: "Hoopla",
  },
  github: {
    clientId: "",
    token: "",
    owner: "",
    repo: "",
    username: "",
  },
  slack: {
    clientId: "",
    clientSecret: "",
    token: "",
    teamName: "",
    hooplaChannelId: "",
    deployChannelId: "",
    codeReviewChannelId: "",
    userToken: "",
    userId: "",
  },
  outlook: {
    clientId: "",
    tenantId: "",
    accessToken: "",
    refreshToken: "",
  },
  general: {
    refreshIntervalMs: 5 * 60 * 1000,
    calendarNames: "",
  },
};

// === Filter Types ===

export type PRState = "open" | "closed" | "merged";

export interface PRFilterState {
  search: string;
  states: PRState[];
  authors: string[];
  labels: string[];
  dateFrom: string | null;  // ISO date string
  dateTo: string | null;    // ISO date string
}
