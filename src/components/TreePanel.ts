import { createJsonNode } from './JsonTree';

export function renderTree(
  container: HTMLElement,
  data: unknown,
  expandedPaths: Set<string>,
  searchResults: Set<string>,
  onToggle: (path: string) => void,
  arrayPageSize: number = 50
): void {
  container.innerHTML = '';

  if (data === null || data === undefined) {
    const empty = document.createElement('div');
    empty.className = 'text-gray-400 text-sm p-4';
    empty.textContent = 'No valid JSON to display';
    container.appendChild(empty);
    return;
  }

  container.appendChild(
    createJsonNode('', data, '$', 0, expandedPaths, searchResults, onToggle, arrayPageSize)
  );
}
