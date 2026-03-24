const express = require('express');
const router = express.Router();
const db = require('../config/database');

router.get('/', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM notes ORDER BY tanggal_dibuat DESC');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ error: 'Gagal mengambil data catatan' });
    }
});

router.get('/:id', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Catatan tidak ditemukan' });
        }
        res.json(rows[0]);
    } catch (error) {
        res.status(500).json({ error: 'Gagal mengambil data catatan' });
    }
});

router.post('/', async (req, res) => {
    try {
        const { judul, isi } = req.body;
        
        if (!judul || judul.trim() === '') {
            return res.status(400).json({ error: 'Judul harus diisi' });
        }

        const [result] = await db.query(
            'INSERT INTO notes (judul, isi) VALUES (?, ?)',
            [judul, isi || null]
        );
        
        const [newNote] = await db.query('SELECT * FROM notes WHERE id = ?', [result.insertId]);
        res.status(201).json(newNote[0]);
    } catch (error) {
        res.status(500).json({ error: 'Gagal membuat catatan' });
    }
});

router.put('/:id', async (req, res) => {
    try {
        const { judul, isi } = req.body;
        
        if (!judul || judul.trim() === '') {
            return res.status(400).json({ error: 'Judul harus diisi' });
        }

        const [result] = await db.query(
            'UPDATE notes SET judul = ?, isi = ? WHERE id = ?',
            [judul, isi || null, req.params.id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Catatan tidak ditemukan' });
        }

        const [updatedNote] = await db.query('SELECT * FROM notes WHERE id = ?', [req.params.id]);
        res.json(updatedNote[0]);
    } catch (error) {
        res.status(500).json({ error: 'Gagal mengupdate catatan' });
    }
});

router.delete('/:id', async (req, res) => {
    try {
        const [result] = await db.query('DELETE FROM notes WHERE id = ?', [req.params.id]);
        
        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Catatan tidak ditemukan' });
        }

        res.json({ message: 'Catatan berhasil dihapus' });
    } catch (error) {
        res.status(500).json({ error: 'Gagal menghapus catatan' });
    }
});

module.exports = router;
