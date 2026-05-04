import {
  createAppState,
  updateText,
  updateSearch,
  toggleExpand,
  getFormatted,
  createSmartDebouncer,
  type AppState,
} from './state';
import { compressJson } from './utils/json';
import { createToolbar } from './components/Toolbar';
import { createEditor, setEditorContent, showParseError, clearDiagnostics } from './components/EditorPanel';
import { renderTree } from './components/TreePanel';
import type { EditorView } from '@codemirror/view';

let state: AppState;
let editorView: EditorView;
let treeContainer: HTMLElement;
let suppressEditorUpdate = false;

export const App = {
  mount(container: HTMLElement): void {
    state = createAppState();

    container.className = 'h-screen flex flex-col';

    const toolbarEl = document.createElement('div');
    const mainArea = document.createElement('div');
    mainArea.className = 'flex flex-1 overflow-hidden';

    const editorPanel = document.createElement('div');
    editorPanel.id = 'editor-panel';
    editorPanel.className = 'w-1/2 border-r overflow-auto';

    treeContainer = document.createElement('div');
    treeContainer.id = 'tree-panel';
    treeContainer.className = 'w-1/2 overflow-auto p-2';

    mainArea.appendChild(editorPanel);
    mainArea.appendChild(treeContainer);

    container.appendChild(toolbarEl);
    container.appendChild(mainArea);

    const debouncer = createSmartDebouncer((text: string) => {
      state = updateText(state, text);
      updateDiagnostics();
      renderTreePanel();
    });

    createToolbar(toolbarEl, {
      onFormat() {
        const formatted = getFormatted(state);
        if (formatted !== null) {
          suppressEditorUpdate = true;
          debouncer.flush();
          setEditorContent(editorView, formatted);
          state = updateText(state, formatted);
          suppressEditorUpdate = false;
          updateDiagnostics();
          renderTreePanel();
        }
      },
      onCompress() {
        if (state.lastValidJson !== null) {
          suppressEditorUpdate = true;
          debouncer.flush();
          const compressed = compressJson(state.lastValidJson);
          setEditorContent(editorView, compressed);
          state = updateText(state, compressed);
          suppressEditorUpdate = false;
          updateDiagnostics();
          renderTreePanel();
        }
      },
      onCopy() {
        navigator.clipboard.writeText(state.rawText).catch(() => {
          try {
            const ta = document.createElement('textarea');
            ta.value = state.rawText;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (_) {
            // copy not available
          }
        });
      },
      onSearch(query: string) {
        state = updateSearch(state, query);
        renderTreePanel();
      },
    });

    editorView = createEditor(editorPanel, (text: string) => {
      if (!suppressEditorUpdate) {
        debouncer.update(text);
      }
    });

    renderTreePanel();
  },
};

function updateDiagnostics(): void {
  if (state.errorDetail) {
    showParseError(
      editorView,
      state.errorDetail.line,
      state.errorDetail.column,
      state.errorDetail.message
    );
  } else {
    clearDiagnostics(editorView);
  }
}

function renderTreePanel(): void {
  renderTree(
    treeContainer,
    state.parsedJson,
    state.expandedPaths,
    new Set(state.searchResults),
    (path: string) => {
      state = toggleExpand(state, path);
      renderTreePanel();
    }
  );
}
