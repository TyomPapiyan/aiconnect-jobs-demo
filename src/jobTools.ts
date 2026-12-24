import type { ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { searchJobs, type Job, type JobQuery } from './jobs.ts';

const LEVELS: Job['level'][] = ['intern', 'junior', 'middle'];

export const SEARCH_JOBS: ToolDefinition = {
  name: 'search_jobs',
  title: 'Search jobs',
  description: 'Search the site\'s job catalog by keywords (title, company or skill), level and remote work.',
  annotations: { readOnlyHint: true },
  inputSchema: {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Keywords, for example "python llm"' },
      level: { type: 'string', enum: LEVELS },
      remote: { type: 'boolean' },
      limit: { type: 'integer', minimum: 1, maximum: 10 },
    },
    additionalProperties: false,
  },
};

/** Arguments come from the model, so every field is checked before use. */
export function parseQuery(args: Record<string, unknown>): JobQuery | string {
  const q: JobQuery = {};
  if (args.query !== undefined) {
    if (typeof args.query !== 'string') return 'query must be a string';
    q.query = args.query.slice(0, 200);
  }
  if (args.level !== undefined) {
    if (!LEVELS.includes(args.level as Job['level'])) return `level must be one of ${LEVELS.join(', ')}`;
    q.level = args.level as Job['level'];
  }
  if (args.remote !== undefined) {
    if (typeof args.remote !== 'boolean') return 'remote must be true or false';
    q.remote = args.remote;
  }
  if (args.limit !== undefined) {
    if (!Number.isInteger(args.limit)) return 'limit must be an integer';
    q.limit = args.limit as number;
  }
  return q;
}

/** A ToolSource that runs in the page itself: no MCP server needed for one read-only tool. */
export class JobToolSource implements ToolSource {
  // plain field, not a parameter property: Node runs this file with type stripping only
  private readonly jobs?: Job[];

  constructor(jobs?: Job[]) {
    this.jobs = jobs;
  }

  async listTools(): Promise<ToolDefinition[]> {
    return [SEARCH_JOBS];
  }

  async callTool(name: string, args: Record<string, unknown>): Promise<string> {
    if (name !== SEARCH_JOBS.name) throw new Error(`Unknown tool: ${name}`);
    const q = parseQuery(args);
    if (typeof q === 'string') return JSON.stringify({ error: q });
    const jobs = searchJobs(q, this.jobs);
    return JSON.stringify({ count: jobs.length, jobs });
  }
}
