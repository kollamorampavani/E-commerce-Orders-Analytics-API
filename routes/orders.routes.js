import express from 'express';
import { readDB, writeDB } from '../dbUtils.js';

const router = express.Router();

// 1. Create Order: POST /orders
router.post('/', async (req, res) => {
    const { productId, quantity } = req.body;
    const db = await readDB();
    const product = db.products.find(p => p.id === productId);

    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }

    if (product.stock < quantity) {
        return res.status(400).json({ message: 'Insufficient stock' });
    }

    const totalAmount = product.price * quantity;
    const newOrder = {
        id: db.orders.length > 0 ? db.orders[db.orders.length - 1].id + 1 : 1,
        productId,
        quantity,
        totalAmount,
        status: 'placed',
        createdAt: new Date().toISOString().split('T')[0]
    };

    // Reduce stock
    product.stock -= quantity;
    db.orders.push(newOrder);

    await writeDB(db);
    res.status(201).json(newOrder);
});

// 2. Get All Orders: GET /orders
router.get('/', async (req, res) => {
    const db = await readDB();
    res.status(200).json(db.orders);
});

// 3. Cancel Order (Soft Delete): DELETE /orders/:orderId
router.delete('/:orderId', async (req, res) => {
    const orderId = parseInt(req.params.orderId);
    const db = await readDB();
    const order = db.orders.find(o => o.id === orderId);

    if (!order) {
        return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status === 'cancelled') {
        return res.status(400).json({ message: 'Already cancelled orders cannot be cancelled again' });
    }

    const currentDate = new Date().toISOString().split('T')[0];
    if (order.createdAt !== currentDate) {
        return res.status(400).json({ message: 'Cancellation allowed only if order.createdAt === currentDate' });
    }

    // Revert stock
    const product = db.products.find(p => p.id === order.productId);
    if (product) {
        product.stock += order.quantity;
    }

    order.status = 'cancelled';
    await writeDB(db);
    res.status(200).json({ message: 'Order cancelled successfully', order });
});

// 4. Change Order Status: PATCH /orders/change-status/:orderId
router.patch('/change-status/:orderId', async (req, res) => {
    const orderId = parseInt(req.params.orderId);
    const { status: newStatus } = req.body;
    const db = await readDB();
    const order = db.orders.find(o => o.id === orderId);

    if (!order) {
        return res.status(404).json({ message: 'Order not found' });
    }

    if (order.status === 'cancelled' || order.status === 'delivered') {
        return res.status(400).json({ message: 'Cannot change status of cancelled or delivered orders' });
    }

    const statusFlow = {
        'placed': 'shipped',
        'shipped': 'delivered'
    };

    if (statusFlow[order.status] !== newStatus) {
        return res.status(400).json({ message: `Cannot skip status. Next status should be ${statusFlow[order.status]}` });
    }

    order.status = newStatus;
    await writeDB(db);
    res.status(200).json(order);
});

export default router;
