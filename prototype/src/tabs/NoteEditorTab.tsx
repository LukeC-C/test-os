import { useState } from 'react';
import { download, exportPdf, toDocxBlob, toMarkdown } from '../school/export';
import { useNotesStore } from '../school/notesStore';
import type { TabProps } from '../workspace/registry';
import '../panes/panes.css';

const AGENT = 'agent';

/** A class's notes: the agent's notes and materials, the owner's notes, and export (spec §9.1). */
export default function NoteEditorTab({ tab }: TabProps) {
  const classId = tab.params?.classId ?? '';
  const notes = useNotesStore((s) => s.byClass[classId]);
  const { setAgentNotes, addUserNote, updateUserNote } = useNotesStore.getState();
  const [selected, setSelected] = useState<string>(AGENT);
  const [menu, setMenu] = useState(false);
  if (!notes) return <div className="pane-placeholder">No notes for this class</div>;

  const userNote = notes.userNotes.find((n) => n.id === selected);
  const docTitle = userNote ? `${tab.title} — ${userNote.title}` : `${tab.title} — agent notes`;
  const docBody = userNote ? userNote.body : notes.agentNotes;
  const fileBase = docTitle.replace(/[^\w-]+/g, '-').replace(/-+/g, '-').toLowerCase();

  const exportAs = async (kind: 'md' | 'pdf' | 'docx') => {
    setMenu(false);
    if (kind === 'md') download(`${fileBase}.md`, new Blob([toMarkdown(docTitle, docBody)], { type: 'text/markdown' }));
    if (kind === 'pdf') exportPdf(`${fileBase}.pdf`, docTitle, docBody);
    if (kind === 'docx') download(`${fileBase}.docx`, await toDocxBlob(docTitle, docBody));
  };

  return (
    <div className="note-editor">
      <aside className="note-editor__side">
        <h3 className="pane-title">{tab.title}</h3>
        <button className="note-editor__item" aria-pressed={selected === AGENT} onClick={() => setSelected(AGENT)}>
          Agent notes
        </button>
        <div className="note-editor__section">Your notes</div>
        {notes.userNotes.map((n) => (
          <button key={n.id} className="note-editor__item" aria-pressed={selected === n.id} onClick={() => setSelected(n.id)}>
            {n.title || 'Untitled'}
          </button>
        ))}
        <button className="note-editor__new" onClick={() => setSelected(addUserNote(classId))}>
          New note
        </button>
        <div className="note-editor__section">Materials</div>
        <ul className="note-editor__files">
          {notes.files.map((f) => (
            <li key={f}>{f}</li>
          ))}
        </ul>
      </aside>
      <section className="note-editor__main">
        <div className="note-editor__toolbar">
          {userNote ? (
            <input
              aria-label="Note title"
              className="note-editor__title"
              value={userNote.title}
              onChange={(e) => updateUserNote(classId, userNote.id, { title: e.target.value })}
            />
          ) : (
            <span className="note-editor__title">Agent notes</span>
          )}
          <div className="note-editor__export">
            <button aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              Export
            </button>
            {menu && (
              <div role="menu" className="menu">
                <button role="menuitem" onClick={() => exportAs('md')}>Markdown</button>
                <button role="menuitem" onClick={() => exportAs('pdf')}>PDF</button>
                <button role="menuitem" onClick={() => exportAs('docx')}>DOCX</button>
              </div>
            )}
          </div>
        </div>
        {userNote ? (
          <textarea
            aria-label="Note body"
            className="note-editor__body"
            value={userNote.body}
            onChange={(e) => updateUserNote(classId, userNote.id, { body: e.target.value })}
          />
        ) : (
          <textarea
            aria-label="Agent notes"
            className="note-editor__body"
            value={notes.agentNotes}
            onChange={(e) => setAgentNotes(classId, e.target.value)}
          />
        )}
      </section>
    </div>
  );
}
