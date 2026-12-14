/**
 * Draft storage for result entry.
 *
 * Scores typed on the result upload form are kept in the browser storage, so a
 * page refresh, an app restart or a lost connection never loses them. A draft is
 * removed once the scores reach the server.
 */

export type DraftScore = { ca1: string; ca2: string; exam: string };

export type DraftContext = {
  subject: string;
  classAssigned: string;
  sessionId: string;
  termId: string;
};

export type ResultDraft = DraftContext & {
  contextKey: string;
  scores: Record<string, DraftScore>;
  savedAt: number;
};

const STORAGE_KEY = 'haa-result-draft-v1';

export function draftContextKey(context: DraftContext): string {
  return [context.sessionId, context.termId, context.classAssigned, context.subject].join('|');
}

function readAll(): Record<string, ResultDraft> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, ResultDraft>;
  } catch {
    return {};
  }
}

function writeAll(drafts: Record<string, ResultDraft>): void {
  if (typeof window === 'undefined') return;
  try {
    if (Object.keys(drafts).length === 0) {
      window.localStorage.removeItem(STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
  } catch {
    // Storage can be full or blocked; the form still works, the draft is just not kept.
  }
}

export function readDraft(context: DraftContext): ResultDraft | null {
  const draft = readAll()[draftContextKey(context)];
  return draft && draft.scores ? draft : null;
}

/** The most recently edited draft, used to reopen the form where it stopped. */
export function readLatestDraft(): ResultDraft | null {
  const drafts = Object.values(readAll()).filter((draft) => draft && draft.scores);
  if (drafts.length === 0) return null;
  return drafts.sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))[0];
}

export function saveDraft(context: DraftContext, scores: Record<string, DraftScore>): void {
  const contextKey = draftContextKey(context);
  const drafts = readAll();

  if (Object.keys(scores).length === 0) {
    delete drafts[contextKey];
    writeAll(drafts);
    return;
  }

  drafts[contextKey] = { ...context, contextKey, scores, savedAt: Date.now() };
  writeAll(drafts);
}

export function clearDraft(context: DraftContext): void {
  const drafts = readAll();
  delete drafts[draftContextKey(context)];
  writeAll(drafts);
}

/** Forget one student, for example after that student's row was saved alone. */
export function clearDraftStudent(context: DraftContext, admissionNumber: string): void {
  const contextKey = draftContextKey(context);
  const drafts = readAll();
  const draft = drafts[contextKey];
  if (!draft) return;

  delete draft.scores[admissionNumber];
  if (Object.keys(draft.scores).length === 0) {
    delete drafts[contextKey];
  } else {
    draft.savedAt = Date.now();
  }
  writeAll(drafts);
}
