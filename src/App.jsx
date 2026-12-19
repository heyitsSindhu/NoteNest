
import { useState, useEffect } from "react";
import {
  Plus, Search, Pin, Trash2, Edit3, X,
  FileText, Download, Tag, BookOpen
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import { io } from "socket.io-client";
import "./App.css";

// Deployed backend URL
const API = "https://notenest-2unx.onrender.com/api/notes";
const SERVER = "https://notenest-2unx.onrender.com";

const socket = io(SERVER, {
  autoConnect: false
});

function App() {
  const [notes, setNotes] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [editing, setEditing] = useState(null);
  const [showEditor, setShowEditor] = useState(false);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [colour, setColour] = useState("#FFF4BD");

  // Load notes from deployed backend
  const loadNotes = async () => {
    try {
      const response = await fetch(API);

      if (!response.ok) {
        throw new Error("Unable to load notes");
      }

      const data = await response.json();
      setNotes(data);
    } catch (error) {
      console.error("Loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotes();

    socket.connect();
    socket.on("notesUpdated", loadNotes);

    return () => {
      socket.off("notesUpdated", loadNotes);
      socket.disconnect();
    };
  }, []);

  // Reset editor
  const resetEditor = () => {
    setShowEditor(false);
    setEditing(null);
    setTitle("");
    setContent("");
    setTags("");
    setColour("#FFF4BD");
  };

  // Create new note
  const openNewNote = () => {
    resetEditor();
    setShowEditor(true);
  };

  // Save or update note
  const saveNote = async () => {
    if (!title.trim()) {
      alert("Please enter a title!");
      return;
    }

    const noteData = {
      title: title.trim(),
      content,
      tags: tags.split(",").map(t => t.trim()).filter(Boolean),
      colour
    };

    try {
      const response = editing
        ? await fetch(`${API}/${editing._id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(noteData)
          })
        : await fetch(API, {
            method: "POST",
            headers: {
              "Content-Type": "application/json"
            },
            body: JSON.stringify(noteData)
          });

      if (!response.ok) {
        throw new Error("Could not save note");
      }

      resetEditor();
      await loadNotes();

    } catch (error) {
      alert(error.message);
    }
  };

  // Delete note
  const deleteNote = async (id) => {
    if (!window.confirm("Are you sure you want to delete this note?")) {
      return;
    }

    try {
      const response = await fetch(`${API}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        throw new Error("Could not delete note");
      }

      await loadNotes();

    } catch (error) {
      alert(error.message);
    }
  };

  // Edit note
  const editNote = (note) => {
    setEditing(note);
    setTitle(note.title);
    setContent(note.content || "");
    setTags((note.tags || []).join(", "));
    setColour(note.colour || "#FFF4BD");
    setShowEditor(true);
  };

  // Pin or unpin note
  const togglePin = async (note) => {
    try {
      const response = await fetch(`${API}/${note._id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          pinned: !note.pinned
        })
      });

      if (!response.ok) {
        throw new Error("Could not update pin");
      }

      await loadNotes();

    } catch (error) {
      alert(error.message);
    }
  };

  // Export note as Markdown
  const exportNote = (note) => {
    const file = new Blob(
      [
        `# ${note.title}\n\n${note.content}\n\nTags: ${
          (note.tags || []).join(", ")
        }`
      ],
      { type: "text/markdown" }
    );

    const url = URL.createObjectURL(file);
    const link = document.createElement("a");

    link.href = url;
    link.download = `${note.title || "note"}.md`;
    link.click();

    URL.revokeObjectURL(url);
  };

  // Get unique tags
  const allTags = [
    ...new Set(notes.flatMap(note => note.tags || []))
  ];

  // Search and filter notes
  const filtered = notes.filter(note =>
    (
      (note.title || "").toLowerCase().includes(search.toLowerCase()) ||
      (note.content || "").toLowerCase().includes(search.toLowerCase())
    ) &&
    (
      filter === "All" ||
      (note.tags || []).includes(filter)
    )
  );

  // Display pinned notes first
  const sortedNotes = [...filtered].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned)
  );

  return (
    <div className="app">

      {/* SIDEBAR */}
      <aside className="sidebar">

        <h2>
          <BookOpen size={25} /> NoteNest
        </h2>

        <p className="side-label">WORKSPACE</p>

        <button
          className={`nav-item ${filter === "All" ? "active" : ""}`}
          onClick={() => setFilter("All")}
        >
          <FileText size={18} /> All Notes
        </button>

        <p className="side-label">YOUR TAGS</p>

        {allTags.map(tag => (
          <button
            className={`nav-item ${filter === tag ? "active" : ""}`}
            key={tag}
            onClick={() => setFilter(tag)}
          >
            <Tag size={16} /> {tag}
          </button>
        ))}

        <div className="sidebar-bottom">
          <p>Organise your thoughts.</p>
          <strong>One note at a time ✨</strong>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <main className="main">

        <header className="topbar">

          <div className="search-box">
            <Search size={19} />

            <input
              placeholder="Search your notes..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>

          <button
            className="create-btn"
            onClick={openNewNote}
          >
            <Plus size={18} /> New Note
          </button>

        </header>

        {/* WELCOME SECTION */}
        <section className="welcome">

          <p>YOUR PERSONAL THINKING SPACE</p>

          <h1>
            Every thought deserves
            <br />
            a little space.
          </h1>

          <span>
            Capture ideas, organise thoughts and create something wonderful.
          </span>

        </section>

        {/* NOTES SECTION */}
        <section className="notes-section">

          <div className="section-heading">

            <h2>
              {filter === "All" ? "Your Notes" : filter}
            </h2>

            <span>{filtered.length} notes</span>

          </div>

          {loading ? (
            <div className="empty">
              <p>Loading your notes...</p>
            </div>
          ) : (
            <div className="notes-grid">

              {sortedNotes.map(note => (

                <article
                  className="note-card"
                  key={note._id}
                  style={{
                    backgroundColor: note.colour || "#FFF4BD"
                  }}
                >

                  <div className="note-actions">

                    <button
                      onClick={() => togglePin(note)}
                      title="Pin note"
                    >
                      <Pin
                        size={17}
                        fill={note.pinned ? "currentColor" : "none"}
                      />
                    </button>

                    <button
                      onClick={() => editNote(note)}
                      title="Edit note"
                    >
                      <Edit3 size={17} />
                    </button>

                    <button
                      onClick={() => exportNote(note)}
                      title="Export note"
                    >
                      <Download size={17} />
                    </button>

                    <button
                      onClick={() => deleteNote(note._id)}
                      title="Delete note"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                  <h3>{note.title}</h3>

                  <div className="note-content">
                    <ReactMarkdown>
                      {note.content || ""}
                    </ReactMarkdown>
                  </div>

                  <div className="note-tags">

                    {(note.tags || []).map(tag => (
                      <span key={tag}>#{tag}</span>
                    ))}

                  </div>

                  {note.pinned && (
                    <span className="pinned-label">
                      📌 Pinned
                    </span>
                  )}

                </article>

              ))}

            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div className="empty">

              <FileText size={42} />

              <h3>No notes found</h3>

              <p>Create your first note to get started!</p>

            </div>
          )}

        </section>

      </main>

      {/* NOTE EDITOR */}
      {showEditor && (

        <div className="modal-overlay">

          <div className="editor">

            <div className="editor-heading">

              <h2>
                {editing ? "Edit Note" : "Create a Note"}
              </h2>

              <button onClick={resetEditor}>
                <X />
              </button>

            </div>

            <input
              className="title-input"
              placeholder="Give your note a title..."
              value={title}
              onChange={e => setTitle(e.target.value)}
            />

            <textarea
              placeholder="Start writing your thoughts... Markdown supported!"
              value={content}
              onChange={e => setContent(e.target.value)}
            />

            <input
              placeholder="Tags (separate with commas)"
              value={tags}
              onChange={e => setTags(e.target.value)}
            />

            <label>Choose note colour</label>

            <div className="colour-options">

              {[
                "#FFF4BD",
                "#FFDDE5",
                "#D9F0FF",
                "#DDF5DF",
                "#E9DEFF"
              ].map(c => (

                <button
                  key={c}
                  style={{
                    background: c,
                    outline: colour === c
                      ? "2px solid #333"
                      : "none"
                  }}
                  onClick={() => setColour(c)}
                />

              ))}

            </div>

            <button
              className="save-btn"
              onClick={saveNote}
            >
              {editing ? "Update Note" : "Save Note"}
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default App;
