import { markMirrored, pendingMirror } from "@/lib/clinic/db";

export const CLOUD = {
  name: "App_gestao_veritas",
  ref: "vaphsayxfslosnvyngop",
  url: "https://vaphsayxfslosnvyngop.supabase.co",
  key: "sb_publishable_vISGMpC-ViukkmZ6juaWyA_ChmL5zVp",
  repo: "https://github.com/fezanin2303/App_gestao_veritas",
};

const SESSION_KEY = "fluxo-nuvem-sessao";

type Session = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
  user_id: string;
};

export type CloudProbe = "ok" | "sem-tabelas" | "sem-rede";

function headers(token?: string): HeadersInit {
  return {
    apikey: CLOUD.key,
    Authorization: `Bearer ${token || CLOUD.key}`,
    "Content-Type": "application/json",
  };
}

function userId(token: string): string {
  const part = token.split(".")[1] ?? "";
  const json = atob(part.replace(/-/g, "+").replace(/_/g, "/"));
  const payload = JSON.parse(json) as { sub?: string };
  return payload.sub ?? "";
}

export function loadSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (!session.access_token || !session.user_id) return null;
    return session;
  } catch {
    return null;
  }
}

function saveSession(session: Session | null) {
  if (!session) localStorage.removeItem(SESSION_KEY);
  else localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

async function message(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { msg?: string; message?: string; error_description?: string; code?: string };
    return body.msg || body.error_description || body.message || body.code || `Erro ${response.status}`;
  } catch {
    return `Erro ${response.status}`;
  }
}

export async function probeCloud(): Promise<CloudProbe> {
  try {
    const response = await fetch(`${CLOUD.url}/rest/v1/contas?select=codigo&limit=1`, { headers: headers() });
    if (response.status === 404) return "sem-tabelas";
    if (response.ok || response.status === 401) return "ok";
    return "sem-rede";
  } catch {
    return "sem-rede";
  }
}

export async function signInCloud(email: string, password: string): Promise<string | null> {
  const response = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) return message(response);
  const body = (await response.json()) as { access_token: string; refresh_token: string; expires_in?: number; user?: { email?: string; id?: string } };
  const id = body.user?.id || userId(body.access_token);
  saveSession({
    access_token: body.access_token,
    refresh_token: body.refresh_token,
    expires_at: Date.now() + (body.expires_in ?? 3600) * 1000,
    email: body.user?.email || email,
    user_id: id,
  });
  return null;
}

export function signOutCloud() {
  saveSession(null);
}

async function freshToken(): Promise<Session | null> {
  const session = loadSession();
  if (!session) return null;
  if (session.expires_at > Date.now() + 30_000) return session;
  const response = await fetch(`${CLOUD.url}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!response.ok) {
    saveSession(null);
    return null;
  }
  const body = (await response.json()) as { access_token: string; refresh_token: string; expires_in?: number };
  const next: Session = {
    ...session,
    access_token: body.access_token,
    refresh_token: body.refresh_token || session.refresh_token,
    expires_at: Date.now() + (body.expires_in ?? 3600) * 1000,
    user_id: userId(body.access_token) || session.user_id,
  };
  saveSession(next);
  return next;
}

export async function mirrorCloud(): Promise<string> {
  const session = await freshToken();
  if (!session) return "Entre com o e-mail do consultório antes de espelhar.";
  const probe = await probeCloud();
  if (probe === "sem-tabelas") return "As tabelas do espelho ainda não existem neste projeto. Falta aplicar o SQL — a senha do Postgres não veio com as chaves.";
  if (probe === "sem-rede") return "Sem rede para o Supabase.";
  const batches = pendingMirror();
  if (batches.length === 0) return "Nada pendente. O computador já está em dia com o que foi enviado.";
  let count = 0;
  for (const batch of batches) {
    const conflict = batch.key === "chave" ? "user_id,chave" : "user_id,codigo";
    const payload = batch.rows.map((row) => ({ ...row, user_id: session.user_id }));
    const response = await fetch(`${CLOUD.url}/rest/v1/${batch.table}?on_conflict=${conflict}`, {
      method: "POST",
      headers: { ...headers(session.access_token), Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return `${batch.table}: ${await message(response)}`;
    await markMirrored(
      batch.table,
      batch.key,
      batch.rows.map((row) => String(row[batch.key] ?? "")),
    );
    count += payload.length;
  }
  return `${count} registro(s) espelhado(s) em ${CLOUD.name}. O caixa continua valendo neste computador.`;
}
