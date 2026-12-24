import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ChatRequest, ChatResponse, ProviderSession } from '@tensorpass/aiconnect';
import { searchJobs } from '../src/jobs.ts';
import { JobToolSource, parseQuery } from '../src/jobTools.ts';
import { askJobAssistant } from '../src/assistant.ts';

test('searchJobs matches keywords across title and skills, then filters', () => {
  assert.deepEqual(searchJobs({ query: 'python llm' }).map((j) => j.id), ['j2']);
  assert.deepEqual(searchJobs({ query: 'PyTorch', level: 'junior' }).map((j) => j.id), ['j1']);
  assert.deepEqual(searchJobs({ remote: true, level: 'junior' }).map((j) => j.id), ['j4']);
  assert.equal(searchJobs({ limit: 99 }).length, 5);
  assert.equal(searchJobs({ query: 'cobol' }).length, 0);
});

test('parseQuery rejects arguments a model may get wrong', () => {
  assert.equal(parseQuery({ level: 'senior' }), 'level must be one of intern, junior, middle');
  assert.equal(parseQuery({ remote: 'yes' }), 'remote must be true or false');
  assert.equal(parseQuery({ limit: 2.5 }), 'limit must be an integer');
  assert.deepEqual(parseQuery({ query: 'rag', remote: true }), { query: 'rag', remote: true });
});

test('the tool source lists search_jobs and answers in JSON', async () => {
  const tools = new JobToolSource();
  const [def] = await tools.listTools();
  assert.equal(def.name, 'search_jobs');
  assert.equal(def.annotations?.readOnlyHint, true);
  assert.deepEqual(JSON.parse(await tools.callTool('search_jobs', { query: 'sql' })).jobs.map((j: { id: string }) => j.id), ['j3']);
  assert.deepEqual(JSON.parse(await tools.callTool('search_jobs', { level: 'lead' })), { error: 'level must be one of intern, junior, middle' });
  await assert.rejects(tools.callTool('delete_jobs', {}), /Unknown tool/);
});

/** A model that first calls search_jobs, then streams an answer built from the tool result. */
function scriptedSession(): ProviderSession & { requests: ChatRequest[] } {
  const requests: ChatRequest[] = [];
  return {
    providerId: 'fake',
    model: 'fake-1',
    requests,
    async chat(request: ChatRequest): Promise<ChatResponse> {
      requests.push(request);
      const last = request.messages.at(-1)!;
      if (last.role !== 'tool') {
        return {
          message: { role: 'assistant', content: '', toolCalls: [{ id: 'c1', name: 'search_jobs', arguments: { query: 'llm', level: 'intern' } }] },
          finishReason: 'toolCalls',
          model: 'fake-1',
        };
      }
      const { jobs } = JSON.parse(String(last.content));
      const text = `Found ${jobs.length}: ${jobs[0].title} at ${jobs[0].company}.`;
      for (const chunk of text.match(/.{1,8}/g)!) request.onText?.(chunk);
      return { message: { role: 'assistant', content: text }, finishReason: 'stop', model: 'fake-1' };
    },
  };
}

test('a question streams text, runs the tool once and returns the final answer', async () => {
  const session = scriptedSession();
  const streamed: string[] = [];
  const calls: string[] = [];
  const { added, answer } = await askJobAssistant(session, [], 'Any AI internships?', {
    onText: (d) => streamed.push(d),
    onToolCall: (c) => calls.push(c.name),
  });

  assert.equal(answer, 'Found 1: AI Engineer Intern at Sevan Labs.');
  assert.equal(streamed.join(''), answer);
  assert.deepEqual(calls, ['search_jobs']);
  assert.equal(session.requests[0].messages[0].role, 'system');
  assert.deepEqual(session.requests[0].tools?.map((t) => t.name), ['search_jobs']);
  assert.deepEqual(added.map((m) => m.role), ['assistant', 'tool', 'assistant']);
});
