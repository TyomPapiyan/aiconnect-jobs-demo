import { finalAnswer, runConversation } from '@tensorpass/aiconnect';
import type { ChatMessage, ConversationHooks, ProviderSession } from '@tensorpass/aiconnect';
import { JobToolSource } from './jobTools.ts';

export const SYSTEM_PROMPT =
  'You help visitors find junior and intern jobs from this site\'s catalog. ' +
  'Always call search_jobs before naming a job, and only name jobs it returned. ' +
  'If nothing matches, say so and suggest a broader search.';

export interface AskResult {
  added: ChatMessage[];
  answer: string;
}

/** One question: streams the text, runs search_jobs when the model asks for it, returns the new turns. */
export async function askJobAssistant(
  session: ProviderSession,
  transcript: ChatMessage[],
  question: string,
  hooks: ConversationHooks = {},
  tools = new JobToolSource(),
): Promise<AskResult> {
  const history = transcript.length ? transcript : [{ role: 'system', content: SYSTEM_PROMPT } as ChatMessage];
  const added = await runConversation({
    session,
    tools,
    messages: [...history, { role: 'user', content: question }],
    maxToolCalls: 3,
    ...hooks,
  });
  return { added, answer: finalAnswer(added)?.content ?? '' };
}
