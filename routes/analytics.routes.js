import express from 'express';
import { readDB } from '../dbUtils.js';

const router = express.Router();

// 1. All Orders with Count: GET /analytics/allorders
router.get('/allorders', async (req, res) => {
    const db = await readDB();
    const orders = db.orders.map(order => order); // Using map as requested
    res.status(200).json({
        totalOrders: orders.length,
        orders
    });
});

// 2. Cancelled Orders with Count: GET /analytics/cancelled-orders
router.get('/cancelled-orders', async (req, res) => {
    const db = await readDB();
    const cancelledOrders = db.orders.filter(order => order.status === 'cancelled');
    res.status(200).json({
        count: cancelledOrders.length,
        orders: cancelledOrders
    });
});

// 3. Shipped Orders with Count: GET /analytics/shipped
router.get('/shipped', async (req, res) => {
    const db = await readDB();
    const shippedOrders = db.orders.filter(order => order.status === 'shipped');
    res.status(200).json({
        count: shippedOrders.length,
        orders: shippedOrders
    });
});

// 4. Total Revenue by Product: GET /analytics/total-revenue/:productId
router.get('/total-revenue/:productId', async (req, res) => {
    const productId = parseInt(req.params.productId);
    const db = await readDB();
    const product = db.products.find(p => p.id === productId);

    if (!product) {
        return res.status(404).json({ message: 'Product not found' });
    }

    const revenue = db.orders
        .filter(order => order.productId === productId && order.status !== 'cancelled')
        .reduce((sum, order) => sum + (order.quantity * product.price), 0);

    res.status(200).json({
        productId,
        productName: product.name,
        totalRevenue: revenue
    });
});

// 5. Overall Revenue: GET /analytics/alltotalrevenue
router.get('/alltotalrevenue', async (req, res) => {
    const db = await readDB();

    const totalRevenue = db.orders
        .filter(order => order.status !== 'cancelled')
        .reduce((sum, order) => {
            const product = db.products.find(p => p.id === order.productId);
            const price = product ? product.price : 0;
            return sum + (order.quantity * price);
        }, 0);

    res.status(200).json({ totalRevenue });
});

export default router;
