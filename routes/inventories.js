var express = require('express');
var router = express.Router();

let inventoryModel = require('../schemas/inventories');

function parseQuantity(value) {
  let qty = Number(value);
  if (!Number.isFinite(qty) || qty <= 0) return null;
  return qty;
}

// GET ALL inventories (populate product)
router.get('/', async function (req, res) {
  try {
    let result = await inventoryModel.find().populate('product');
    res.send(result);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// GET inventory by ID (populate product)
router.get('/:id', async function (req, res) {
  try {
    let id = req.params.id;
    let result = await inventoryModel.findById(id).populate('product');
    if (!result) return res.status(404).send({ message: 'ID NOT FOUND' });
    res.send(result);
  } catch (error) {
    res.status(404).send({ message: error.message });
  }
});

// POST add_stock { product, quantity } -> tăng stock
router.post('/add_stock', async function (req, res) {
  try {
    let { product, quantity } = req.body;
    let qty = parseQuantity(quantity);
    if (!product || qty === null) {
      return res.status(400).send({ message: 'product and quantity (>0) are required' });
    }

    let updated = await inventoryModel.findOneAndUpdate(
      { product },
      {
        $inc: { stock: qty },
        // Don't include fields that are also in $inc to avoid MongoDB conflicts
        $setOnInsert: { product },
      },
      { new: true, upsert: true }
    ).populate('product');

    res.send(updated);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// POST remove_stock { product, quantity } -> giảm stock
router.post('/remove_stock', async function (req, res) {
  try {
    let { product, quantity } = req.body;
    let qty = parseQuantity(quantity);
    if (!product || qty === null) {
      return res.status(400).send({ message: 'product and quantity (>0) are required' });
    }

    let updated = await inventoryModel.findOneAndUpdate(
      { product, stock: { $gte: qty } },
      { $inc: { stock: -qty } },
      { new: true }
    ).populate('product');

    if (!updated) return res.status(400).send({ message: 'Not enough stock' });
    res.send(updated);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// POST reservation { product, quantity } -> giảm stock, tăng reserved
router.post('/reservation', async function (req, res) {
  try {
    let { product, quantity } = req.body;
    let qty = parseQuantity(quantity);
    if (!product || qty === null) {
      return res.status(400).send({ message: 'product and quantity (>0) are required' });
    }

    let updated = await inventoryModel.findOneAndUpdate(
      { product, stock: { $gte: qty } },
      { $inc: { stock: -qty, reserved: qty } },
      { new: true }
    ).populate('product');

    if (!updated) return res.status(400).send({ message: 'Not enough stock to reserve' });
    res.send(updated);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// POST sold { product, quantity } -> giảm reserved, tăng soldCount
router.post('/sold', async function (req, res) {
  try {
    let { product, quantity } = req.body;
    let qty = parseQuantity(quantity);
    if (!product || qty === null) {
      return res.status(400).send({ message: 'product and quantity (>0) are required' });
    }

    let updated = await inventoryModel.findOneAndUpdate(
      { product, reserved: { $gte: qty } },
      { $inc: { reserved: -qty, soldCount: qty } },
      { new: true }
    ).populate('product');

    if (!updated) return res.status(400).send({ message: 'Not enough reserved to mark as sold' });
    res.send(updated);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

module.exports = router;

