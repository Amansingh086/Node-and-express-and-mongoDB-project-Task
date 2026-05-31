const noteForm = document.querySelector("#noteForm");
const noteId = document.querySelector("#noteId");
const titleInput = document.querySelector("#title");
const contentInput = document.querySelector("#content");
const pinnedInput = document.querySelector("#isPinned");
const notesGrid = document.querySelector("#notesGrid");
const statusText = document.querySelector("#status");
const noteCount = document.querySelector("#noteCount");
const cancelBtn = document.querySelector("#cancelBtn");
const refreshBtn = document.querySelector("#refreshBtn");

let notes = [];

function setStatus(message) {
  statusText.textContent = message;
  statusText.style.display = message ? "block" : "none";
}

function resetForm() {
  noteId.value = "";
  noteForm.reset();
  titleInput.focus();
}

function formatDate(value) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function renderNotes() {
  noteCount.textContent = `${notes.length} ${notes.length === 1 ? "note" : "notes"}`;
  notesGrid.innerHTML = "";

  if (!notes.length) {
    setStatus("No notes yet.");
    return;
  }

  setStatus("");

  notes.forEach((note) => {
    const card = document.createElement("article");
    card.className = "note-card";

    card.innerHTML = `
      <div>
        <h3>${note.isPinned ? "Pinned: " : ""}${escapeHtml(note.title)}</h3>
        <p>${escapeHtml(note.content)}</p>
      </div>
      <div>
        <div class="note-meta">${formatDate(note.updatedAt || note.createdAt)}</div>
        <div class="note-actions">
          <button class="text-button" type="button" data-action="edit" data-id="${note._id}">Edit</button>
          <button class="danger-button" type="button" data-action="delete" data-id="${note._id}">Delete</button>
        </div>
      </div>
    `;

    notesGrid.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function loadNotes() {
  try {
    setStatus("Loading notes...");
    const response = await fetch("/api/notes");

    if (!response.ok) {
      throw new Error("Could not load notes");
    }

    notes = await response.json();
    renderNotes();
  } catch (error) {
    setStatus(`${error.message}. Check that MongoDB and the server are running.`);
  }
}

async function saveNote(event) {
  event.preventDefault();

  const id = noteId.value;
  const payload = {
    title: titleInput.value.trim(),
    content: contentInput.value.trim(),
    isPinned: pinnedInput.checked,
  };

  const response = await fetch(id ? `/api/notes/${id}` : "/api/notes", {
    method: id ? "PUT" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    setStatus(error.message || "Could not save note");
    return;
  }

  resetForm();
  await loadNotes();
}

async function deleteNote(id) {
  const response = await fetch(`/api/notes/${id}`, { method: "DELETE" });

  if (!response.ok) {
    const error = await response.json();
    setStatus(error.message || "Could not delete note");
    return;
  }

  await loadNotes();
}

notesGrid.addEventListener("click", async (event) => {
  const button = event.target.closest("button");

  if (!button) {
    return;
  }

  const note = notes.find((item) => item._id === button.dataset.id);

  if (!note) {
    return;
  }

  if (button.dataset.action === "edit") {
    noteId.value = note._id;
    titleInput.value = note.title;
    contentInput.value = note.content;
    pinnedInput.checked = note.isPinned;
    titleInput.focus();
    return;
  }

  if (button.dataset.action === "delete") {
    await deleteNote(note._id);
  }
});

noteForm.addEventListener("submit", saveNote);
cancelBtn.addEventListener("click", resetForm);
refreshBtn.addEventListener("click", loadNotes);

loadNotes();
