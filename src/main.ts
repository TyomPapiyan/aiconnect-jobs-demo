import { AiConnect } from '@tensorpass/aiconnect';
import type { ChatMessage, ConnectionState } from '@tensorpass/aiconnect';
import { askJobAssistant, SYSTEM_PROMPT } from './assistant.ts';

// The site key is public; create yours with `npx @tensorpass/aiconnect site-key <domain>`.
const siteKey = import.meta.env.VITE_TENSORPASS_SITE_KEY as string | undefined;
const client = new AiConnect(siteKey ? { siteKey } : {});

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const connectButton = $<HTMLButtonElement>('connect');
const signIns = $<HTMLDivElement>('sign-ins');
const statusLine = $<HTMLParagraphElement>('status');
const form = $<HTMLFormElement>('ask');
const answer = $<HTMLParagraphElement>('answer');

const STATUS_TEXT: Record<string, string> = {
  checking: 'Looking for AI Wallet…',
  noWallet: 'Add AI Wallet to your browser and reload this page, or sign in below.',
  disconnected: 'Use your own AI on this site.',
  connecting: 'Approve this site in the AI Wallet window.',
  signingIn: 'Continue in the sign in window.',
};

function render(state: ConnectionState): void {
  connectButton.hidden = state.status !== 'disconnected' && state.status !== 'error';
  signIns.hidden = state.status !== 'noWallet';
  form.hidden = state.status !== 'connected';
  if (state.status === 'connected') statusLine.textContent = `Answered by your ${state.providerName} account.`;
  else if (state.status === 'error') statusLine.textContent = state.message;
  else statusLine.textContent = STATUS_TEXT[state.status] ?? '';
}

render(client.state);
client.subscribe(render);
connectButton.addEventListener('click', () => client.connect());

for (const account of client.webAccounts) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = account === 'tensorpass' ? 'Sign in with TensorPass' : 'Sign in with OpenRouter';
  // signIn must run inside the click handler, or the browser blocks its popup
  button.addEventListener('click', () => client.signIn(account).catch((e: Error) => (statusLine.textContent = e.message)));
  signIns.append(button);
}

// The page keeps the transcript, so later questions see earlier tool results.
let transcript: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }];

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const question = String(new FormData(form).get('question') ?? '').trim();
  form.reset();
  const { state } = client;
  if (!question || state.status !== 'connected') return;
  answer.textContent = '';
  try {
    const { added, answer: text } = await askJobAssistant(state.session, transcript, question, {
      onText: (delta) => (answer.textContent += delta),
      onToolCall: (call) => (statusLine.textContent = `Searching jobs: ${JSON.stringify(call.arguments)}`),
    });
    transcript = [...transcript, { role: 'user', content: question }, ...added];
    answer.textContent = text || answer.textContent;
    statusLine.textContent = `Answered by your ${state.providerName} account.`;
  } catch (e) {
    statusLine.textContent = (e as Error).message;
  }
});
