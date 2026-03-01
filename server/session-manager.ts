import fs from 'fs/promises';
import path from 'path';
import { config } from './config.js';

export interface SessionInfo {
  id: string;
  cwd: string;
  timestamp: number;
  slug?: string;
  messageCount?: number;
}

export interface SessionEvent {
  type: string;
  timestamp: number;
  [key: string]: any;
}

export class SessionManager {
  private projectsDir: string;

  constructor() {
    this.projectsDir = config.claudeCode.projectsDir;
  }

  /**
   * Encode project path the same way Claude Code does
   * Example: "D:/workspace/project" -> "D--workspace-project"
   */
  private encodeProjectPath(cwd: string): string {
    return cwd.replace(/[:\\/]/g, '-');
  }

  /**
   * List all sessions for a given working directory
   */
  async listSessions(cwd?: string): Promise<SessionInfo[]> {
    const sessions: SessionInfo[] = [];

    try {
      if (cwd) {
        // List sessions for specific project
        const encodedPath = this.encodeProjectPath(cwd);
        const projectDir = path.join(this.projectsDir, encodedPath);
        const sessionFiles = await this.findJsonlFiles(projectDir);

        for (const file of sessionFiles) {
          const sessionInfo = await this.parseSessionFile(file);
          if (sessionInfo) {
            sessions.push(sessionInfo);
          }
        }
      } else {
        // List all sessions across all projects
        const projectDirs = await fs.readdir(this.projectsDir, {
          withFileTypes: true,
        });

        console.log(`[SessionManager] Found ${projectDirs.length} project directories`);

        for (const dir of projectDirs) {
          if (dir.isDirectory()) {
            const projectPath = path.join(this.projectsDir, dir.name);
            const sessionFiles = await this.findJsonlFiles(projectPath);

            console.log(`[SessionManager] Project ${dir.name}: ${sessionFiles.length} sessions`);

            for (const file of sessionFiles) {
              const sessionInfo = await this.parseSessionFile(file);
              if (sessionInfo) {
                sessions.push(sessionInfo);
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('Error listing sessions:', error);
    }

    console.log(`[SessionManager] Total sessions loaded: ${sessions.length}`);

    // Sort by timestamp descending (newest first)
    return sessions.sort((a, b) => b.timestamp - a.timestamp);
  }

  /**
   * Find all .jsonl files in a directory
   */
  private async findJsonlFiles(dir: string): Promise<string[]> {
    try {
      const files = await fs.readdir(dir);
      return files
        .filter((file) => file.endsWith('.jsonl'))
        .map((file) => path.join(dir, file));
    } catch (error) {
      return [];
    }
  }

  /**
   * Parse a session JSONL file to extract metadata
   */
  private async parseSessionFile(
    filePath: string
  ): Promise<SessionInfo | null> {
    try {
      const content = await fs.readFile(filePath, 'utf-8');
      const lines = content
        .split('\n')
        .filter((line) => line.trim().length > 0);

      if (lines.length === 0) {
        console.log(`[SessionManager] Skipping empty file: ${path.basename(filePath)}`);
        return null;
      }

      // Parse all events to find metadata
      let cwd = '';
      let timestamp = 0;
      let slug = '';

      for (const line of lines) {
        try {
          const event: SessionEvent = JSON.parse(line);

          // Extract cwd from first event that has it
          if (!cwd && event.cwd) {
            cwd = event.cwd;
          }

          // Extract timestamp from first user message
          if (!timestamp && event.type === 'user' && event.timestamp) {
            timestamp =
              typeof event.timestamp === 'string'
                ? new Date(event.timestamp).getTime()
                : event.timestamp;
          }

          // Extract slug from first user message
          if (!slug && event.type === 'user') {
            // Check if slug field exists
            if (event.slug) {
              slug = event.slug;
            }
            // Otherwise extract from message content
            else if (event.message?.content) {
              const content =
                typeof event.message.content === 'string'
                  ? event.message.content
                  : '';
              slug = content.substring(0, 50).trim() || 'Untitled Session';
            }
          }

          // Stop if we have all metadata
          if (cwd && timestamp && slug) {
            break;
          }
        } catch (parseError) {
          // Skip invalid lines
          continue;
        }
      }

      const sessionInfo = {
        id: path.basename(filePath, '.jsonl'),
        cwd: cwd || '',
        timestamp: timestamp || 0,
        slug: slug || 'Untitled Session',
        messageCount: lines.length,
      };

      console.log(`[SessionManager] Parsed ${path.basename(filePath)}: cwd=${!!cwd}, timestamp=${!!timestamp}, slug="${slug.substring(0, 20)}..."`);

      return sessionInfo;
    } catch (error) {
      console.error(`Error parsing session file ${filePath}:`, error);
      return null;
    }
  }

  /**
   * Read session events (paginated)
   */
  async readSession(
    sessionId: string,
    cwd?: string,
    offset: number = 0,
    limit: number = 50
  ): Promise<SessionEvent[]> {
    try {
      let sessionFile: string;

      if (cwd) {
        const encodedPath = this.encodeProjectPath(cwd);
        sessionFile = path.join(
          this.projectsDir,
          encodedPath,
          `${sessionId}.jsonl`
        );
      } else {
        // Search all projects
        sessionFile = await this.findSessionFile(sessionId);
      }

      const content = await fs.readFile(sessionFile, 'utf-8');
      const lines = content
        .split('\n')
        .filter((line) => line.trim().length > 0);

      const events: SessionEvent[] = lines
        .slice(offset, offset + limit)
        .map((line) => JSON.parse(line));

      return events;
    } catch (error) {
      console.error(`Error reading session ${sessionId}:`, error);
      return [];
    }
  }

  /**
   * Find a session file by ID across all projects
   */
  private async findSessionFile(sessionId: string): Promise<string> {
    const projectDirs = await fs.readdir(this.projectsDir, {
      withFileTypes: true,
    });

    for (const dir of projectDirs) {
      if (dir.isDirectory()) {
        const candidatePath = path.join(
          this.projectsDir,
          dir.name,
          `${sessionId}.jsonl`
        );

        try {
          await fs.access(candidatePath);
          return candidatePath;
        } catch {
          continue;
        }
      }
    }

    throw new Error(`Session file not found: ${sessionId}`);
  }
}
