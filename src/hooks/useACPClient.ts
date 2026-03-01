import { useCallback, useRef } from 'react';
import { useWebSocket } from './useWebSocket';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number;
  method: string;
  params?: any;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

export function useACPClient() {
  const wsUrl = import.meta.env.PROD
    ? `ws://${window.location.host}/ws`
    : 'ws://localhost:3737/ws';

  const { send, subscribe, isConnected, isConnecting } =
    useWebSocket({ url: wsUrl });

  const requestIdRef = useRef(0);

  const request = useCallback(
    async <T = any>(method: string, params?: any): Promise<T> => {
      return new Promise((resolve, reject) => {
        const id = ++requestIdRef.current;

        const rpcRequest: JsonRpcRequest = {
          jsonrpc: '2.0',
          id,
          method,
          params,
        };

        // Subscribe to response
        const unsubscribe = subscribe(
          `response:${id}`,
          (response: JsonRpcResponse) => {
            if (response.error) {
              reject(
                new Error(
                  `${response.error.message} (code: ${response.error.code})`
                )
              );
            } else {
              resolve(response.result);
            }
          }
        );

        // Send request
        send(rpcRequest);

        // Set timeout
        setTimeout(() => {
          unsubscribe();
          reject(new Error('Request timeout'));
        }, 30000);
      });
    },
    [send, subscribe]
  );

  // ACP methods
  const initialize = useCallback(
    async (params: any) => {
      return request('initialize', params);
    },
    [request]
  );

  const newSession = useCallback(
    async (params: { cwd: string }) => {
      return request('newSession', params);
    },
    [request]
  );

  const loadSession = useCallback(
    async (params: { sessionId: string; cwd?: string }) => {
      return request('loadSession', params);
    },
    [request]
  );

  const prompt = useCallback(
    async (params: {
      sessionId: string;
      message: string;
      files?: string[];
    }) => {
      return request('prompt', params);
    },
    [request]
  );

  const cancelSession = useCallback(
    async (params: { sessionId: string }) => {
      return request('session/cancel', params);
    },
    [request]
  );

  const listSessions = useCallback(
    async (params?: { cwd?: string }) => {
      return request('unstable_listSessions', params || {});
    },
    [request]
  );

  const resumeSession = useCallback(
    async (params: { sessionId: string; cwd: string }) => {
      return request('unstable_resumeSession', params);
    },
    [request]
  );

  const forkSession = useCallback(
    async (params: { sessionId: string; cwd: string }) => {
      return request('unstable_forkSession', params);
    },
    [request]
  );

  const setSessionModel = useCallback(
    async (params: { sessionId: string; model: string }) => {
      return request('unstable_setSessionModel', params);
    },
    [request]
  );

  return {
    isConnected,
    isConnecting,
    subscribe,

    // ACP methods
    initialize,
    newSession,
    loadSession,
    prompt,
    cancelSession,
    listSessions,
    resumeSession,
    forkSession,
    setSessionModel,
  };
}
