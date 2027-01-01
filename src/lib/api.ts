import AsyncStorage from '@react-native-async-storage/async-storage';

/** Where the PC is and the pairing code, as shown in the PC app's "Phone remote" panel. */
export type Connection = {
  hosts: string[];
  port: number;
  code: string;
  name?: string;
  /** The host from `hosts` that answered last time. */
  host?: string;
};

export type Assignment = 'Off' | 'A' | 'B' | 'Both';

export type AppInfo = {
  key: string;
  name: string;
  kind: 'none' | 'everything' | 'app';
  playing: boolean;
  running: boolean;
  hasIcon: boolean;
};

export type Source = {
  slot: number;
  letter: 'A' | 'B';
  key: string;
  name: string;
  level: number;
  summary: string;
  error: string | null;
};

export type Speaker = {
  id: string;
  name: string;
  bluetooth: boolean;
  connected: boolean;
  connecting: boolean;
  live: boolean;
  assignment: Assignment;
  volume: number;
  delay: number;
  status: string;
  error: string | null;
};

export type RemoteState = {
  pc: string;
  running: boolean;
  status: string;
  statusWarning: boolean;
  master: number;
  masterMuted: boolean;
  pcVolume: number;
  pcMuted: boolean;
  pcDevice: string;
  muteLaptop: boolean;
  sources: Source[];
  apps: AppInfo[];
  speakers: Speaker[];
};

export type Command =
  | { action: 'start' | 'stop' }
  | { action: 'master' | 'pcVolume'; value: number }
  | { action: 'masterMute' | 'pcMute' | 'muteLaptop'; value: boolean }
  | { action: 'source'; slot: number; key: string }
  | { action: 'speakerAssign'; id: string; value: Assignment }
  | { action: 'speakerVolume' | 'speakerDelay'; id: string; value: number }
  | { action: 'connect'; id: string };

export class ApiError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

const STORAGE_KEY = 'fullhouse.connection';
export const DEFAULT_PORT = 5280;

export async function loadConnection(): Promise<Connection | null> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Connection) : null;
  } catch {
    return null;
  }
}

export async function saveConnection(c: Connection | null) {
  if (c) await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(c));
  else await AsyncStorage.removeItem(STORAGE_KEY);
}

/** Reads the QR code from the PC app: {"fha":1,"hosts":[...],"port":5280,"code":"123456","name":"PC"} */
export function parseQr(data: string): Connection | null {
  try {
    const j = JSON.parse(data);
    if (j?.fha !== 1 || !Array.isArray(j.hosts) || typeof j.code !== 'string') return null;
    return { hosts: j.hosts.map(String), port: Number(j.port) || DEFAULT_PORT, code: j.code, name: j.name };
  } catch {
    return null;
  }
}

/** Accepts "192.168.0.5" or "192.168.0.5:5280". */
export function parseAddress(address: string, code: string): Connection | null {
  const m = address.trim().match(/^(?:https?:\/\/)?([\w.-]+)(?::(\d+))?\/?$/);
  if (!m || !code.trim()) return null;
  return { hosts: [m[1]], port: m[2] ? Number(m[2]) : DEFAULT_PORT, code: code.trim() };
}

const base = (host: string, port: number) => `http://${host}:${port}`;

async function request(url: string, init: RequestInit = {}, timeoutMs = 4000): Promise<Response> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } catch {
    throw new ApiError("Can't reach your PC");
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Finds which of the PC's addresses works from this phone and checks the pairing code.
 * Returns the connection with `host` filled in.
 */
export async function connect(c: Connection): Promise<Connection> {
  const candidates = c.host ? [c.host, ...c.hosts.filter((h) => h !== c.host)] : c.hosts;
  let host: string | undefined;
  for (const h of candidates) {
    try {
      const res = await request(`${base(h, c.port)}/api/hello`, {}, 2500);
      if (res.ok) {
        host = h;
        break;
      }
    } catch {
      // try the next address
    }
  }
  if (!host) throw new ApiError("Can't find your PC. Check that Full House Audio is open and your phone is on the same Wi-Fi.");
  const next = { ...c, host };
  await getState(next);
  return next;
}

async function parse(res: Response): Promise<RemoteState> {
  if (res.status === 401) throw new ApiError('Wrong pairing code', 401);
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(body?.error ?? 'Something went wrong', res.status);
  return body as RemoteState;
}

export async function getState(c: Connection): Promise<RemoteState> {
  const res = await request(`${base(c.host ?? c.hosts[0], c.port)}/api/state`, { headers: { 'X-Code': c.code } });
  return parse(res);
}

export async function send(c: Connection, command: Command): Promise<RemoteState> {
  const res = await request(`${base(c.host ?? c.hosts[0], c.port)}/api/command`, {
    method: 'POST',
    headers: { 'X-Code': c.code, 'Content-Type': 'application/json' },
    body: JSON.stringify(command),
  });
  return parse(res);
}

export const iconUrl = (c: Connection, key: string) =>
  `${base(c.host ?? c.hosts[0], c.port)}/api/icon?key=${encodeURIComponent(key)}&code=${encodeURIComponent(c.code)}`;
