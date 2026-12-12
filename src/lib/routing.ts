// The open view is stored in the URL hash so a reload returns to the same tool.
import { CATEGORIES, TOOLS, type CategoryId } from '../data/tools';

export type AppView =
  | { kind: 'dashboard' }
  | { kind: 'category'; categoryId: CategoryId }
  | { kind: 'tool'; toolId: string }
  | { kind: 'pqc-compliance' }
  | { kind: 'favorites' }
  | { kind: 'recent' };

export function viewToHash(view: AppView): string {
  switch (view.kind) {
    case 'dashboard':
      return '#/';
    case 'tool':
      return `#/tool/${encodeURIComponent(view.toolId)}`;
    case 'category':
      return `#/category/${view.categoryId}`;
    case 'favorites':
      return '#/favorites';
    case 'recent':
      return '#/recent';
    case 'pqc-compliance':
      return '#/security';
  }
}

export function hashToView(hash: string): AppView {
  const parts = (hash || '').replace(/^#/, '').split('/').filter(Boolean);
  const [head, rawId] = parts;
  if (head === 'tool' && rawId) {
    const toolId = decodeURIComponent(rawId);
    if (TOOLS.some((tool) => tool.id === toolId)) return { kind: 'tool', toolId };
  }
  if (head === 'category' && rawId && CATEGORIES.some((cat) => cat.id === rawId)) {
    return { kind: 'category', categoryId: rawId as CategoryId };
  }
  if (head === 'favorites') return { kind: 'favorites' };
  if (head === 'recent') return { kind: 'recent' };
  if (head === 'security') return { kind: 'pqc-compliance' };
  return { kind: 'dashboard' };
}
