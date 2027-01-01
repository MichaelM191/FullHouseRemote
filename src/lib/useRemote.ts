import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ApiError, connect, getState, send, type Command, type Connection, type RemoteState } from './api';
import { useConnection } from './connection';

const POLL_MS = 600;

/**
 * Keeps a live copy of the PC app's state (polling while the app is open) and sends commands.
 * Commands update the screen immediately (optimistic), then settle on the PC's answer.
 */
export function useRemote(conn: Connection) {
  const { setConnection } = useConnection();
  const [state, setState] = useState<RemoteState | null>(null);
  const [online, setOnline] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const connRef = useRef(conn);
  useEffect(() => {
    connRef.current = conn;
  }, [conn]);
  const lastCommandAt = useRef(0);
  const commandSeq = useRef(0);
  const failures = useRef(0);

  const poll = useCallback(async () => {
    const startedAt = Date.now();
    try {
      const s = await getState(connRef.current);
      // A command sent while this poll was in flight is newer than what we just got.
      if (lastCommandAt.current > startedAt - 150) return;
      setState(s);
      setOnline(true);
      setError(null);
      failures.current = 0;
    } catch (e) {
      failures.current++;
      if (e instanceof ApiError && e.status === 401) {
        setError('The pairing code changed on your PC. Scan the new code.');
        setOnline(false);
        return;
      }
      if (failures.current >= 2) setOnline(false);
      // The PC may have a new address (e.g. switched Wi-Fi ↔ Ethernet): look again every few tries.
      if (failures.current % 4 === 0) {
        try {
          const found = await connect(connRef.current);
          if (found.host !== connRef.current.host) await setConnection(found);
        } catch {
          // still offline
        }
      }
    }
  }, [setConnection]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let active = AppState.currentState === 'active';
    let stopped = false;

    const loop = async () => {
      if (stopped || !active) return;
      await poll();
      if (!stopped && active) timer = setTimeout(loop, POLL_MS);
    };

    const sub = AppState.addEventListener('change', (s) => {
      const nowActive = s === 'active';
      if (nowActive && !active) {
        active = true;
        loop();
      } else if (!nowActive) {
        active = false;
        if (timer) clearTimeout(timer);
      }
    });

    loop();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
      sub.remove();
    };
  }, [poll]);

  const run = useCallback(async (command: Command, optimistic?: (s: RemoteState) => RemoteState) => {
    lastCommandAt.current = Date.now();
    const seq = ++commandSeq.current;
    if (optimistic) setState((s) => (s ? optimistic(s) : s));
    try {
      const s = await send(connRef.current, command);
      if (seq === commandSeq.current) setState(s);
      setOnline(true);
    } catch (e) {
      if (e instanceof ApiError && e.status && e.status !== 401) setError(e.message);
      else setOnline(false);
    } finally {
      lastCommandAt.current = Date.now();
    }
  }, []);

  return { state, online, error, run, refresh: poll };
}

/** Sends at most one value per interval while a slider moves, plus the final value. */
export function useThrottled<T>(fn: (v: T) => void, ms = 120) {
  const last = useRef(0);
  const pending = useRef<{ v: T } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  }, [fn]);

  return useCallback(
    (v: T) => {
      const now = Date.now();
      if (now - last.current >= ms) {
        last.current = now;
        fnRef.current(v);
      } else {
        pending.current = { v };
        if (!timer.current)
          timer.current = setTimeout(() => {
            timer.current = null;
            if (pending.current) {
              last.current = Date.now();
              fnRef.current(pending.current.v);
              pending.current = null;
            }
          }, ms - (now - last.current));
      }
    },
    [ms],
  );
}
