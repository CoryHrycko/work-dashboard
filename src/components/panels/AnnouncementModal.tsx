import { useState, useCallback } from "react";
import type { DeploymentEvent } from "../../types";
import type { DeploymentVersionSettings } from "../../hooks/useDeploymentSettings";
import { toDeploymentDate } from "../../hooks/useDeploymentSettings";

const RECIPIENTS = [
  "Mal Hartford",
  "Andrew Gross",
  "Jonathan Dorsey",
  "Jake Hatmacher",
  "Sarah Helm",
  "Jackie Ramey",
];

const MONITORING = "AWS Amplify and LaunchDarkly";
const RELEASE_OWNER = "Vinnie Dauer";

function formatDeploymentTime(date: Date | null): string {
  if (!date) return "TBD";
  return (
    date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "America/New_York",
    }) +
    " " +
    date
      .toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "America/New_York",
      })
      .toLowerCase() +
    " ET"
  );
}

interface AnnouncementModalProps {
  deployment: DeploymentEvent;
  settings: DeploymentVersionSettings;
  onUpdateSettings: (patch: Partial<DeploymentVersionSettings>) => Promise<void>;
  onClose: () => void;
}

export default function AnnouncementModal({
  deployment,
  settings,
  onUpdateSettings,
  onClose,
}: AnnouncementModalProps) {
  const [scope, setScope] = useState(settings.scope);
  const [qaOwner, setQaOwner] = useState(settings.qaOwner || "Mal Hartford");
  const [copied, setCopied] = useState(false);
  const [marking, setMarking] = useState(false);

  const deployDate = toDeploymentDate(deployment.scheduledDate ?? "", settings.time);

  const buildMessage = useCallback(() => {
    const mentions = RECIPIENTS.map((name) => `@${name}`).join(" ");
    const versionLine =
      deployment.ecomVersion && deployment.erVersion
        ? `${deployment.ecomVersion} / ${deployment.erVersion}`
        : deployment.ecomVersion || deployment.version;
    return [
      mentions,
      `Release: ${versionLine}`,
      `Environment: Production`,
      `Start Time: ${formatDeploymentTime(deployDate)}`,
      `Scope: ${scope || "(please add scope)"}`,
      `Release Owner: ${RELEASE_OWNER}`,
      `QA Tester: ${qaOwner}`,
      `Monitoring: ${MONITORING}`,
      `Next update: At deployment start`,
    ].join("\n");
  }, [deployment, deployDate, scope, qaOwner]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(buildMessage());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleMarkPosted = async () => {
    setMarking(true);
    await onUpdateSettings({ scope, qaOwner, announced: true });
    onClose();
  };

  const handleDismiss = async () => {
    await onUpdateSettings({ scope, qaOwner });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl w-full max-w-xl mx-4 p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">
            📢 48-Hour Deployment Announcement
          </h2>
          <button
            onClick={handleDismiss}
            className="text-gray-400 hover:text-white transition-colors text-xl leading-none"
          >
            ✕
          </button>
        </div>

        <p className="text-sm text-gray-400">
          Copy the message below and paste it into{" "}
          <span className="text-gray-200">#production-deployment</span>.
        </p>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">Scope</span>
            <input
              className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
              placeholder="e.g. TDV, GraphQL migration, etc."
              value={scope}
              onChange={(e) => setScope(e.target.value)}
            />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-gray-400 uppercase tracking-wide">QA Tester</span>
            <input
              className="bg-gray-800 border border-gray-600 rounded-lg px-3 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500"
              value={qaOwner}
              onChange={(e) => setQaOwner(e.target.value)}
            />
          </label>
        </div>

        <div className="bg-gray-800 border border-gray-700 rounded-lg p-3">
          <p className="text-[10px] text-gray-400 uppercase tracking-wide mb-2 font-semibold">
            Message Preview
          </p>
          <pre className="text-xs text-gray-200 whitespace-pre-wrap font-sans leading-relaxed">
            {buildMessage()}
          </pre>
        </div>

        <div className="flex gap-3 justify-end items-center">
          <button
            onClick={handleDismiss}
            className="px-4 py-2 text-sm text-gray-400 hover:text-white transition-colors"
          >
            Remind me later
          </button>
          <button
            onClick={handleCopy}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors min-w-[120px]"
          >
            {copied ? "✓ Copied!" : "Copy Message"}
          </button>
          <button
            onClick={handleMarkPosted}
            disabled={marking}
            className="px-5 py-2 text-sm font-semibold rounded-lg bg-green-700 hover:bg-green-600 disabled:opacity-50 text-white transition-colors"
          >
            {marking ? "Saving…" : "I've Posted It"}
          </button>
        </div>
      </div>
    </div>
  );
}
