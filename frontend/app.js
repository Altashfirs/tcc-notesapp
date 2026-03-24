const API_URL = 'http://localhost:3000/api/notes';


const addNoteForm = document.getElementById('addNoteForm');
const noteTitle = document.getElementById('noteTitle');
const noteContent = document.getElementById('noteContent');
const notesGrid = document.getElementById('notesGrid');
const emptyState = document.getElementById('emptyState');

document.addEventListener('DOMContentLoaded', () => {
    loadNotes();
    addNoteForm.addEventListener('submit', handleAddNote);
});

async function loadNotes() {
    try {
        const response = await fetch(API_URL);
        const notes = await response.json();
        
        if (notes.length === 0) {
            emptyState.classList.remove('hidden');
            notesGrid.innerHTML = '';
        } else {
            emptyState.classList.add('hidden');
            displayNotes(notes);
        }
    } catch (error) {
        alert('Gagal memuat catatan: ' + error.message);
    }
}

function displayNotes(notes) {
    notesGrid.innerHTML = '';
    
    notes.forEach(note => {
        const card = document.createElement('div');
        card.className = 'note-card';
        
        const date = new Date(note.tanggal_dibuat).toLocaleDateString('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
        
        card.innerHTML = `
            <h3 class="note-title">${escapeHtml(note.judul)}</h3>
            <p class="note-content">${escapeHtml(note.isi || 'Tidak ada isi')}</p>
            <div class="note-footer">
                <span class="note-date">${date}</span>
                <div class="note-actions">
                    <button class="btn btn-primary" onclick="editNote(${note.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteNote(${note.id})">Hapus</button>
                </div>
            </div>
        `;
        
        notesGrid.appendChild(card);
    });
}

async function handleAddNote(e) {
    e.preventDefault();
    
    const judul = noteTitle.value.trim();
    const isi = noteContent.value.trim();
    
    if (!judul) {
        alert('Judul tidak boleh kosong!');
        return;
    }
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ judul, isi })
        });
        
        if (response.ok) {
            addNoteForm.reset();
            
            loadNotes();
            
            alert('Catatan berhasil disimpan!');
        } else {
            alert('Gagal menyimpan catatan');
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function editNote(id) {
    try {
        const response = await fetch(API_URL);
        const notes = await response.json();
        const note = notes.find(n => n.id === id);
        
        if (!note) {
            alert('Catatan tidak ditemukan');
            return;
        }
        
        const newJudul = prompt('Edit Judul:', note.judul);
        if (newJudul === null) return;
        
        if (!newJudul.trim()) {
            alert('Judul tidak boleh kosong!');
            return;
        }
        
        const newIsi = prompt('Edit Isi:', note.isi || '');
        if (newIsi === null) return;
        
        const updateResponse = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                judul: newJudul.trim(), 
                isi: newIsi.trim() 
            })
        });
        
        if (updateResponse.ok) {
            loadNotes();
            alert('Catatan berhasil diupdate!');
        } else {
            alert('Gagal mengupdate catatan');
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

async function deleteNote(id) {
    if (!confirm('Yakin ingin menghapus catatan ini?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadNotes();
            alert('Catatan berhasil dihapus!');
        } else {
            alert('Gagal menghapus catatan');
        }
    } catch (error) {
        alert('Error: ' + error.message);
    }
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}
