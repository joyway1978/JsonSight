import { EditorView, keymap, placeholder } from '@codemirror/view';
import { EditorState } from '@codemirror/state';
import { json } from '@codemirror/lang-json';
import { lintGutter, setDiagnostics } from '@codemirror/lint';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';

export function createEditor(container: HTMLElement, onUpdate: (text: string) => void): EditorView {
  const view = new EditorView({
    doc: '',
    extensions: [
      json(),
      lintGutter(),
      history(),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      placeholder('Paste or type JSON here...'),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onUpdate(update.state.doc.toString());
        }
      }),
      EditorView.lineWrapping,
      EditorView.theme({
        '&': { height: '100%' },
        '.cm-scroller': { overflow: 'auto' },
      }),
    ],
    parent: container,
  });
  return view;
}

export function setEditorContent(view: EditorView, text: string): void {
  view.dispatch({
    changes: { from: 0, to: view.state.doc.length, insert: text },
  });
}

export function showParseError(view: EditorView, line: number, column: number, message: string): void {
  view.dispatch(setDiagnostics(view.state, [{
    from: view.state.doc.line(line).from + column - 1,
    to: view.state.doc.line(line).from + column,
    severity: 'error',
    message,
  }]));
}

export function clearDiagnostics(view: EditorView): void {
  view.dispatch(setDiagnostics(view.state, []));
}
