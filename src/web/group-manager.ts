/**
 * Server-side group manager: stores groups of bots for group chat.
 * Groups are persisted to ~/.metabot/groups.json and survive restarts.
 */

import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

export interface ChatGroup {
  id: string;
  name: string;
  members: string[];   // bot names
  createdAt: number;
}

export class GroupManager {
  private groups = new Map<string, ChatGroup>();
  private dataPath: string;

  constructor() {
    this.dataPath = path.join(os.homedir(), '.metabot', 'groups.json');
    this.load();
  }

  create(name: string, members: string[]): ChatGroup {
    const id = `grp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const group: ChatGroup = { id, name, members, createdAt: Date.now() };
    this.groups.set(id, group);
    this.save();
    return group;
  }

  get(id: string): ChatGroup | undefined {
    return this.groups.get(id);
  }

  delete(id: string): boolean {
    const deleted = this.groups.delete(id);
    if (deleted) this.save();
    return deleted;
  }

  list(): ChatGroup[] {
    return Array.from(this.groups.values());
  }

  private load() {
    try {
      if (!fs.existsSync(this.dataPath)) return;
      const data = JSON.parse(fs.readFileSync(this.dataPath, 'utf-8'));
      if (Array.isArray(data)) {
        for (const g of data) {
          if (g.id && g.name && Array.isArray(g.members)) {
            this.groups.set(g.id, g);
          }
        }
      }
    } catch {
      // Corrupted file — start fresh
    }
  }

  private save() {
    try {
      const dir = path.dirname(this.dataPath);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(this.dataPath, JSON.stringify(this.list(), null, 2), 'utf-8');
    } catch {
      // Best-effort persistence
    }
  }
}
