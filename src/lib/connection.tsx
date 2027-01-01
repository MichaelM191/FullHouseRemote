import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadConnection, saveConnection, type Connection } from './api';

type Ctx = {
  /** undefined while loading from storage, null when not paired. */
  connection: Connection | null | undefined;
  setConnection: (c: Connection | null) => Promise<void>;
};

const ConnectionContext = createContext<Ctx>({ connection: undefined, setConnection: async () => {} });

export function ConnectionProvider({ children }: { children: ReactNode }) {
  const [connection, setState] = useState<Connection | null | undefined>(undefined);

  useEffect(() => {
    loadConnection().then(setState);
  }, []);

  const setConnection = useCallback(async (c: Connection | null) => {
    await saveConnection(c);
    setState(c);
  }, []);

  return <ConnectionContext.Provider value={{ connection, setConnection }}>{children}</ConnectionContext.Provider>;
}

export const useConnection = () => useContext(ConnectionContext);
