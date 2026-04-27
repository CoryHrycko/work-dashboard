import { useQuery } from "@tanstack/react-query";
import type {
  AppConfig,
  JiraTicket,
  JiraComment,
  JiraFixVersion,
  JiraBoardItem,
  RaidItem,
  DeploymentDependency,
} from "../types";
import * as jira from "../services/jira";

export function useMyTickets(config: AppConfig) {
  return useQuery<JiraTicket[]>({
    queryKey: [
      "jira",
      "myTickets",
      config.jira.email,
      config.jira.ecomProjectKey,
      config.jira.erProjectKey,
    ],
    queryFn: () => jira.fetchMyTickets(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useMyDoneTickets(config: AppConfig) {
  return useQuery<JiraTicket[]>({
    queryKey: [
      "jira",
      "myDoneTickets",
      config.jira.email,
      config.jira.ecomProjectKey,
      config.jira.erProjectKey,
    ],
    queryFn: () => jira.fetchMyDoneTicketsSprint(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useTeamBugs(config: AppConfig) {
  return useQuery<JiraTicket[]>({
    queryKey: ["jira", "teamBugs"],
    queryFn: () => jira.fetchTeamPRsAndBugs(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useRecentComments(config: AppConfig) {
  return useQuery<JiraComment[]>({
    queryKey: ["jira", "recentComments"],
    queryFn: () => jira.fetchRecentComments(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useFixVersions(config: AppConfig) {
  return useQuery<JiraFixVersion[]>({
    queryKey: ["jira", "fixVersions"],
    queryFn: () => jira.fetchFixVersions(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useEcrpQueueTickets(config: AppConfig) {
  return useQuery<JiraTicket[]>({
    queryKey: ["jira", "ecrpQueueTickets", config.jira.replatformProjectKey],
    queryFn: () => jira.fetchEcrpQueueTickets(config),
    enabled: !!config.jira.apiToken && !!config.jira.replatformProjectKey,
  });
}

export function useMyNowUnblocked(config: AppConfig) {
  const projectKeys = [
    config.jira.ecomProjectKey,
    config.jira.erProjectKey,
    config.jira.replatformProjectKey,
  ].filter(Boolean);
  return useQuery<JiraTicket[]>({
    queryKey: ["jira", "myNowUnblocked", projectKeys.join(","), config.jira.email],
    queryFn: () => jira.fetchNowUnblocked(config, projectKeys, [config.jira.email]),
    enabled: !!config.jira.apiToken && projectKeys.length > 0,
  });
}

export function useTeamNowUnblocked(config: AppConfig) {
  const projectKeys = [config.jira.ecomProjectKey, config.jira.erProjectKey].filter(Boolean);
  const teamMembers = ["Ezra Highsmith", "Alexia Acevedo", "Mark Priestap", "Ryan Haig"];
  return useQuery<JiraTicket[]>({
    queryKey: ["jira", "teamNowUnblocked", projectKeys.join(",")],
    queryFn: () => jira.fetchNowUnblocked(config, projectKeys, teamMembers),
    enabled: !!config.jira.apiToken && projectKeys.length > 0,
  });
}

export function useReplatformBoard(config: AppConfig) {
  return useQuery<JiraBoardItem[]>({
    queryKey: ["jira", "replatformBoard"],
    queryFn: () => jira.fetchReplatformBoard(config),
    enabled: !!config.jira.apiToken,
  });
}

export function useTicketsByKeys(config: AppConfig, keys: string[]) {
  return useQuery<JiraTicket[]>({
    queryKey: ["jira", "ticketsByKeys", keys.slice().sort().join(",")],
    queryFn: () => jira.fetchTicketsByKeys(config, keys),
    enabled: !!config.jira.apiToken && keys.length > 0,
  });
}

export function useVersionDependencies(
  config: AppConfig,
  versionName: string,
  projectKey: string
) {
  return useQuery<DeploymentDependency[]>({
    queryKey: ["jira", "versionDependencies", versionName],
    queryFn: () => jira.fetchVersionDependencies(config, versionName, projectKey),
    enabled: !!config.jira.apiToken && !!versionName && !!projectKey,
  });
}

export function useRaidItems(config: AppConfig) {
  return useQuery<RaidItem[]>({
    queryKey: ["jira", "raidItems"],
    queryFn: () => jira.fetchRaidItems(config),
    enabled: !!config.jira.apiToken,
  });
}
