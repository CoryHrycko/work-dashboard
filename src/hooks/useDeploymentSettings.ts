import { useState, useEffect, useCallback } from "react";
import { Store } from "@tauri-apps/plugin-store";

let _store: Store | null = null;
async function getStore(): Promise<Store> {
  if (!_store) _store = await Store.load(".deployment-settings.dat");
  return _store;
}

export interface DeploymentVersionSettings {
  /** Deployment time in ET, 24-hour "HH:MM" format. Default 15:00. */
  time: string;
  scope: string;
  qaOwner: string;
  announced: boolean;
}

const DEFAULTS: DeploymentVersionSettings = {
  time: "15:00",
  scope: "",
  qaOwner: "",
  announced: false,
};

export function useDeploymentSettings(versionName: string) {
  const [settings, setSettings] = useState<DeploymentVersionSettings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!versionName) return;
    setLoaded(false);
    getStore()
      .then((s) => s.get<DeploymentVersionSettings>(versionName))
      .then((saved: DeploymentVersionSettings | undefined) => {
        setSettings(saved ? { ...DEFAULTS, ...saved } : DEFAULTS);
        setLoaded(true);
      })
      .catch(() => {
        setSettings(DEFAULTS);
        setLoaded(true);
      });
  }, [versionName]);

  const updateSettings = useCallback(
    async (patch: Partial<DeploymentVersionSettings>) => {
      const next = { ...settings, ...patch };
      setSettings(next);
      const s = await getStore();
      await s.set(versionName, next);
      await s.save();
    },
    [versionName, settings]
  );

  return { settings, updateSettings, loaded };
}

/** Parse "YYYY-MM-DD" + "HH:MM" (ET = UTC-4 in spring) into a Date. */
export function toDeploymentDate(
  scheduledDate: string,
  time: string
): Date | null {
  if (!scheduledDate || !time) return null;
  try {
    return new Date(`${scheduledDate}T${time}:00-04:00`);
  } catch {
    return null;
  }
}
