import express from 'express';
import { readDB } from '../dbUtils.js';

const router = express.Router();

// Get all products
router.get('/', async (req, res) => {
    const db = await readDB();
    res.status(200).json(db.products);
});

export default router;
