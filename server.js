const express = require('express');
const path = require('path');
const Database = require('better-sqlite3');

const app = express();
const PORT = 3000;

// Middleware, um JSON im Body zu parsen
app.use(express.json());
app.use(express.static('public'));

// Pfad zur Datenbank-Datei
const dbPath = path.resolve(__dirname, 'database.db');

// Datenbank erstellen/öffnen (Datei statt :memory:)
const db = new Database(dbPath);
console.log(`Verbunden mit SQLite-Datenbank unter: ${dbPath}`);

// Tabelle erstellen, falls sie nicht existiert
db.prepare(`CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT
)`).run();

// -------- CRUD-Routen -------- //

// CREATE – neue Nachricht hinzufügen
app.post('/messages', (req, res) => {
    const { text } = req.body;
    if (!text) {
        return res.status(400).json({ error: 'Text ist erforderlich' });
    }

    const stmt = db.prepare('INSERT INTO messages (text) VALUES (?)');
    const info = stmt.run(text);
    res.status(201).json({ id: info.lastInsertRowid, text });
});

// READ ALL – alle Nachrichten abrufen
app.get('/messages', (req, res) => {
    const stmt = db.prepare('SELECT * FROM messages');
    const rows = stmt.all();
    res.json(rows);
});

// READ ONE – Nachricht nach ID abrufen
app.get('/messages/:id', (req, res) => {
    const { id } = req.params;
    const stmt = db.prepare('SELECT * FROM messages WHERE id = ?');
    const row = stmt.get(id);
    if (!row) {
        return res.status(404).json({ error: 'Nachricht nicht gefunden' });
    }
    res.json(row);
});

// UPDATE – Nachricht aktualisieren
app.put('/messages/:id', (req, res) => {
    const { id } = req.params;
    const { text } = req.body;
    if (!text) {
        return res.status(400).json({ error: 'Text ist erforderlich' });
    }

    const stmt = db.prepare('UPDATE messages SET text = ? WHERE id = ?');
    const info = stmt.run(text, id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Nachricht nicht gefunden' });
    }
    res.json({ id, text });
});

// DELETE – Nachricht löschen
app.delete('/messages/:id', (req, res) => {
    const { id } = req.params;
    const stmt = db.prepare('DELETE FROM messages WHERE id = ?');
    const info = stmt.run(id);
    if (info.changes === 0) {
        return res.status(404).json({ error: 'Nachricht nicht gefunden' });
    }
    res.json({ message: 'Nachricht gelöscht' });
});

// Root-Route
app.get('/', (req, res) => {
    res.send('SQLite + Express API läuft 🚀. Benutze /messages für CRUD.');
});

// Server starten
app.listen(PORT, () => {
    console.log(`Server läuft auf http://localhost:${PORT}`);
});

// Datenbank schließen, wenn der Prozess beendet wird
process.on('SIGINT', () => {
    db.close();
    console.log('Datenbank geschlossen.');
    process.exit(0);
});
