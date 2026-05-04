const VALUE_CLASS: Record<string, string> = {
  string: 'text-green-600',
  number: 'text-blue-600',
  boolean: 'text-orange-500',
  null: 'text-gray-400 italic',
};

const MAX_DEPTH = 100;

export function createJsonNode(
  key: string,
  value: unknown,
  path: string,
  level: number,
  expandedPaths: Set<string>,
  searchResults: Set<string>,
  onToggle: (path: string) => void,
  arrayPageSize: number = 50
): HTMLElement {
  const wrapper = document.createElement('div');
  wrapper.className = 'font-mono text-sm';

  const row = document.createElement('div');
  row.className = 'flex items-start hover:bg-gray-50 cursor-pointer';
  row.style.paddingLeft = `${level * 16}px`;

  if (searchResults.has(path)) {
    row.classList.add('bg-yellow-100');
  }

  if (level >= MAX_DEPTH) {
    const limitSpan = document.createElement('span');
    limitSpan.className = 'text-gray-400 italic';
    limitSpan.textContent = '... (max depth reached)';
    row.appendChild(limitSpan);
    wrapper.appendChild(row);
    return wrapper;
  }

  if (typeof value === 'object' && value !== null) {
    const isArray = Array.isArray(value);
    const isExpanded = expandedPaths.has(path);

    const toggle = document.createElement('span');
    toggle.className = 'inline-block w-4 mr-1 select-none';
    toggle.textContent = isExpanded ? '▼' : '▶';

    const keySpan = document.createElement('span');
    keySpan.className = 'text-purple-600 mr-1';
    keySpan.textContent = key ? `${key}:` : '';

    const summary = document.createElement('span');
    summary.className = 'text-gray-500';
    const len = isArray ? (value as unknown[]).length : Object.keys(value as Record<string, unknown>).length;
    summary.textContent = isArray ? `[] ${len} items` : `{} ${len} keys`;

    row.appendChild(toggle);
    row.appendChild(keySpan);
    row.appendChild(summary);

    row.addEventListener('click', (e) => {
      e.stopPropagation();
      onToggle(path);
    });

    wrapper.appendChild(row);

    if (isExpanded) {
      const childrenContainer = document.createElement('div');
      if (isArray) {
        const arr = value as unknown[];
        const visibleCount = Math.min(arr.length, arrayPageSize);
        for (let i = 0; i < visibleCount; i++) {
          const childPath = `${path}[${i}]`;
          childrenContainer.appendChild(
            createJsonNode(`[${i}]`, arr[i], childPath, level + 1, expandedPaths, searchResults, onToggle, arrayPageSize)
          );
        }
        if (arr.length > arrayPageSize) {
          const loadMore = createLoadMoreRow(path, level + 1, arr.length, arrayPageSize, arrayPageSize, value, expandedPaths, searchResults, onToggle, arrayPageSize);
          childrenContainer.appendChild(loadMore);
        }
      } else {
        const obj = value as Record<string, unknown>;
        for (const k of Object.keys(obj)) {
          const childPath = `${path}.${k}`;
          childrenContainer.appendChild(
            createJsonNode(k, obj[k], childPath, level + 1, expandedPaths, searchResults, onToggle, arrayPageSize)
          );
        }
      }
      wrapper.appendChild(childrenContainer);
    }
  } else {
    const leaf = document.createElement('span');
    leaf.className = 'inline-block w-4 mr-1 select-none';
    leaf.textContent = '\xa0';

    const keySpan = document.createElement('span');
    keySpan.className = 'text-purple-600 mr-1';
    keySpan.textContent = key ? `${key}:` : '';

    const valueSpan = document.createElement('span');
    const typeClass = value === null ? VALUE_CLASS['null'] : VALUE_CLASS[typeof value] || '';
    valueSpan.className = typeClass;

    if (typeof value === 'string') {
      valueSpan.textContent = `"${value}"`;
    } else {
      valueSpan.textContent = String(value);
    }

    row.appendChild(leaf);
    row.appendChild(keySpan);
    row.appendChild(valueSpan);
    wrapper.appendChild(row);
  }

  return wrapper;
}

function createLoadMoreRow(
  parentPath: string,
  level: number,
  totalLength: number,
  currentShown: number,
  pageSize: number,
  value: unknown,
  expandedPaths: Set<string>,
  searchResults: Set<string>,
  onToggle: (path: string) => void,
  arrayPageSize: number
): HTMLElement {
  const row = document.createElement('div');
  row.className = 'flex items-start';
  row.style.paddingLeft = `${level * 16}px`;

  const spacer = document.createElement('span');
  spacer.className = 'inline-block w-4 mr-1';

  const btn = document.createElement('button');
  const remaining = totalLength - currentShown;
  const nextBatch = Math.min(remaining, pageSize);
  btn.className = 'text-blue-500 hover:text-blue-700 cursor-pointer text-sm';
  btn.textContent = `Load ${nextBatch} more... (${remaining} remaining)`;

  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const parent = row.parentElement;
    if (!parent) return;
    row.remove();

    const arr = value as unknown[];
    const nextEnd = Math.min(currentShown + pageSize, totalLength);
    for (let i = currentShown; i < nextEnd; i++) {
      const childPath = `${parentPath}[${i}]`;
      parent.appendChild(
        createJsonNode(`[${i}]`, arr[i], childPath, level, expandedPaths, searchResults, onToggle, arrayPageSize)
      );
    }

    if (nextEnd < totalLength) {
      const more = createLoadMoreRow(
        parentPath, level, totalLength, nextEnd, pageSize, value,
        expandedPaths, searchResults, onToggle, arrayPageSize
      );
      parent.appendChild(more);
    }
  });

  row.appendChild(spacer);
  row.appendChild(btn);
  return row;
}
