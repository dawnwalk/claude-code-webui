import type { WebSocket } from '@fastify/websocket';
import { AgentSideConnection } from '@agentclientprotocol/sdk';
import { ClaudeAcpAgent } from '@zed-industries/claude-code-acp';

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id?: string | number;
  method: string;
  params?: any;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id?: string | number;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

interface JsonRpcNotification {
  jsonrpc: '2.0';
  method: string;
  params?: any;
}

/**
 * Bridge between WebSocket (JSON-RPC) and ACP protocol
 */
export class ACPWebSocketBridge {
  private ws: WebSocket;
  private agent: ClaudeAcpAgent | null = null;
  private connection: AgentSideConnection | null = null;

  constructor(ws: WebSocket) {
    this.ws = ws;
    this.setupWebSocket();
    this.initializeACP();
  }

  private setupWebSocket() {
    this.ws.on('message', (data) => {
      this.handleWebSocketMessage(data);
    });

    this.ws.on('close', () => {
      console.log('WebSocket connection closed');
      this.cleanup();
    });

    this.ws.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  private async initializeACP() {
    try {
      // Create bidirectional stream for ACP
      const stream = this.createBidirectionalStream();

      // Create ACP agent connection
      this.connection = new AgentSideConnection(
        (conn) => {
          this.agent = new ClaudeAcpAgent(conn);
          return this.agent;
        },
        stream as any
      );

      console.log('ACP agent initialized');
    } catch (error) {
      console.error('Failed to initialize ACP:', error);
      this.sendError(null, -32603, 'Failed to initialize ACP agent', error);
    }
  }

  private createBidirectionalStream() {
    const self = this;

    return {
      readable: new ReadableStream({
        start(controller) {
          // This stream represents messages FROM the client TO the agent
          // We'll push messages from handleAcpMethod here
        },
      }),
      writable: new WritableStream({
        write(chunk) {
          // This stream represents messages FROM the agent TO the client
          // Send ACP responses/notifications back to WebSocket
          self.sendToWebSocket(chunk);
        },
      }),
    };
  }

  private async handleWebSocketMessage(data: any) {
    try {
      const message: string =
        typeof data === 'string' ? data : data.toString();
      const rpcMessage: JsonRpcRequest = JSON.parse(message);

      console.log('Received JSON-RPC message:', rpcMessage.method);

      if (!this.agent) {
        this.sendError(
          rpcMessage.id,
          -32603,
          'ACP agent not initialized'
        );
        return;
      }

      // Route to ACP methods
      await this.handleAcpMethod(rpcMessage);
    } catch (error) {
      console.error('Error handling WebSocket message:', error);
      this.sendError(null, -32700, 'Parse error', error);
    }
  }

  private async handleAcpMethod(rpcMessage: JsonRpcRequest) {
    const { method, params, id } = rpcMessage;

    try {
      let result: any;

      switch (method) {
        case 'initialize':
          result = await this.agent!.initialize(params);
          break;

        case 'newSession':
          result = await this.agent!.newSession(params);
          break;

        case 'loadSession':
          result = await this.agent!.loadSession(params);
          break;

        case 'prompt':
          result = await this.agent!.prompt(params);
          break;

        case 'session/cancel':
          await this.agent!.cancel(params);
          result = { success: true };
          break;

        case 'unstable_listSessions':
          result = await this.agent!.unstable_listSessions(params);
          break;

        case 'unstable_resumeSession':
          result = await this.agent!.unstable_resumeSession(params);
          break;

        case 'unstable_forkSession':
          result = await this.agent!.unstable_forkSession(params);
          break;

        case 'unstable_setSessionModel':
          result = await this.agent!.unstable_setSessionModel(params);
          break;

        case 'readTextFile':
          result = await this.agent!.readTextFile(params);
          break;

        case 'writeTextFile':
          result = await this.agent!.writeTextFile(params);
          break;

        default:
          this.sendError(
            id,
            -32601,
            `Method not found: ${method}`
          );
          return;
      }

      // Send success response
      if (id !== undefined) {
        this.sendResponse(id, result);
      }
    } catch (error: any) {
      console.error(`Error executing ${method}:`, error);
      this.sendError(
        id,
        -32603,
        `Internal error: ${error.message}`,
        error
      );
    }
  }

  private sendToWebSocket(message: any) {
    if (this.ws.readyState === this.ws.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  private sendResponse(id: string | number, result: any) {
    const response: JsonRpcResponse = {
      jsonrpc: '2.0',
      id,
      result,
    };
    this.sendToWebSocket(response);
  }

  private sendError(
    id: string | number | null | undefined,
    code: number,
    message: string,
    data?: any
  ) {
    const response: JsonRpcResponse = {
      jsonrpc: '2.0',
      id: id ?? null,
      error: {
        code,
        message,
        data,
      },
    };
    this.sendToWebSocket(response);
  }

  private sendNotification(method: string, params?: any) {
    const notification: JsonRpcNotification = {
      jsonrpc: '2.0',
      method,
      params,
    };
    this.sendToWebSocket(notification);
  }

  private cleanup() {
    this.agent = null;
    this.connection = null;
  }
}
