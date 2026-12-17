export const APP_VERSION = "1.0.002";
export const INSTALL_KIND = "setup.exe";
export const CLINIC_DB_NAME = "fluxo-consultorio";

export type ReleaseManifest = {
  ok?: boolean;
  version: string;
  channel: string;
  package: string;
  setup: string;
  portable: boolean;
  delta?: string;
  deltaFrom?: string;
  notes: string;
  htmlUrl?: string;
  source?: string;
  desktop?: boolean;
};

export function versionBehind(local: string, remote: string): boolean {
  const parse = (value: string) => value.split(".").map((part) => Number(part) || 0);
  const left = parse(local);
  const right = parse(remote);
  const size = Math.max(left.length, right.length);
  for (let index = 0; index < size; index += 1) {
    const a = left[index] ?? 0;
    const b = right[index] ?? 0;
    if (a !== b) return a < b;
  }
  return false;
}

export function deltaApplies(local: string, manifest: ReleaseManifest): boolean {
  return Boolean(manifest.delta) && manifest.deltaFrom === local && versionBehind(local, manifest.version);
}