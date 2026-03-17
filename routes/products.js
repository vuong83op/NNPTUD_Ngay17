var express = require('express');
var router = express.Router();
let productModel = require('../schemas/products');
let inventoryModel = require('../schemas/inventories');
const { default: slugify } = require('slugify');

// GET ALL - Lấy tất cả sản phẩm (không cần truy vấn)
router.get('/', async function (req, res, next) {
  let result = await productModel.find({ isDeleted: false });
  res.send(result);
});

// GET ONE - Lấy sản phẩm theo ID
router.get('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let result = await productModel.findOne({
      isDeleted: false,
      _id: id
    });
    if (result) {
      res.send(result);
    } else {
      res.status(404).send({ message: "ID NOT FOUND" });
    }
  } catch (error) {
    res.status(404).send({ message: error.message });
  }
});

// POST - Tạo sản phẩm mới
router.post('/', async function (req, res, next) {
  try {
    let newProduct = new productModel({
      title: req.body.title,
      slug: slugify(req.body.title, {
        replacement: '-',
        remove: undefined,
        lower: true,
        strict: false,
      }),
      price: req.body.price,
      description: req.body.description,
      images: req.body.images,
      category: req.body.category,
    });
    await newProduct.save();

    // create inventory for this product (idempotent)
    await inventoryModel.updateOne(
      { product: newProduct._id },
      {
        $setOnInsert: {
          product: newProduct._id,
          stock: 0,
          reserved: 0,
          soldCount: 0,
        },
      },
      { upsert: true }
    );

    res.send(newProduct);
  } catch (error) {
    res.status(400).send({ message: error.message });
  }
});

// PUT - Cập nhật sản phẩm theo ID
router.put('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await productModel.findByIdAndUpdate(id, req.body, {
      new: true
    });
    if (updatedItem) {
      res.send(updatedItem);
    } else {
      res.status(404).send({ message: "ID NOT FOUND" });
    }
  } catch (error) {
    res.status(404).send({ message: error.message });
  }
});

// DELETE - Xóa mềm sản phẩm theo ID (soft delete)
router.delete('/:id', async function (req, res, next) {
  try {
    let id = req.params.id;
    let updatedItem = await productModel.findByIdAndUpdate(id, {
      isDeleted: true
    }, {
      new: true
    });
    if (updatedItem) {
      res.send(updatedItem);
    } else {
      res.status(404).send({ message: "ID NOT FOUND" });
    }
  } catch (error) {
    res.status(404).send({ message: error.message });
  }
});

module.exports = router;
