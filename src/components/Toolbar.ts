export interface ToolbarCallbacks {
  onFormat: () => void;
  onCompress: () => void;
  onCopy: () => void;
  onSearch: (query: string) => void;
}

export function createToolbar(container: HTMLElement, callbacks: ToolbarCallbacks): void {
  container.className = 'flex items-center gap-2 p-2 border-b bg-gray-50';

  const formatBtn = document.createElement('button');
  formatBtn.id = 'format-btn';
  formatBtn.className = 'px-3 py-1 text-sm bg-white border rounded hover:bg-gray-100 cursor-pointer';
  formatBtn.textContent = 'Format';
  formatBtn.addEventListener('click', callbacks.onFormat);

  const compressBtn = document.createElement('button');
  compressBtn.id = 'compress-btn';
  compressBtn.className = 'px-3 py-1 text-sm bg-white border rounded hover:bg-gray-100 cursor-pointer';
  compressBtn.textContent = 'Compress';
  compressBtn.addEventListener('click', callbacks.onCompress);

  const copyBtn = document.createElement('button');
  copyBtn.id = 'copy-btn';
  copyBtn.className = 'px-3 py-1 text-sm bg-white border rounded hover:bg-gray-100 cursor-pointer';
  copyBtn.textContent = 'Copy';
  copyBtn.addEventListener('click', callbacks.onCopy);

  const searchInput = document.createElement('input');
  searchInput.id = 'search-input';
  searchInput.className = 'ml-auto px-2 py-1 text-sm border rounded w-48';
  searchInput.placeholder = 'Search...';

  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  searchInput.addEventListener('input', () => {
    if (searchTimer !== null) clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      callbacks.onSearch(searchInput.value);
      searchTimer = null;
    }, 200);
  });

  container.appendChild(formatBtn);
  container.appendChild(compressBtn);
  container.appendChild(copyBtn);
  container.appendChild(searchInput);
}
