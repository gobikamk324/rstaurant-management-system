
const express = require('express');
const router = express.Router();
const Food = require('../models/Food');
const upload = require('../middleware/upload');
const fs = require('fs');
const path = require('path');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

const uploadFoodImage = (req, res, next) => {
  upload.single('image')(req, res, (error) => {
    if (error) return res.status(400).json({ message: error.message });
    next();
  });
};

const deleteImage = (imagePath) => {
  if (!imagePath) return;

  const filePath = path.join(__dirname, '..', imagePath.replace(/^\/+/, ''));
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
};

router.get('/categories/list', async (_req, res) => {
  try {
    res.json(await Food.distinct('category'));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.restaurant) filter.restaurant = req.query.restaurant;
    if (['true', 'false'].includes(req.query.available)) {
      filter.isAvailable = req.query.available === 'true';
    }
    if (req.query.minPrice !== undefined || req.query.maxPrice !== undefined) {
      filter.price = {};
      if (req.query.minPrice !== '') filter.price.$gte = Number(req.query.minPrice);
      if (req.query.maxPrice !== '') filter.price.$lte = Number(req.query.maxPrice);
    }
    if (req.query.search) {
      filter.$or = ['name', 'description', 'category'].map((key) => ({
        [key]: { $regex: req.query.search, $options: 'i' },
      }));
    }

    res.json(await Food.find(filter).populate('restaurant', 'name city').sort({ createdAt: -1 }));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

router.post('/', uploadFoodImage, async (req, res) => {
  let created = false;
  try {
    const food = await Food.create({
      ...req.body,
      price: Number(req.body.price),
      image: req.file ? `/uploads/${req.file.filename}` : '',
    });
    created = true;
    res.status(201).json(await food.populate('restaurant', 'name city'));
  } catch (error) {
    if (req.file && !created) deleteImage(`/uploads/${req.file.filename}`);
    res.status(created ? 500 : 400).json({ message: error.message });
  }
});

router.put('/:id', uploadFoodImage, async (req, res) => {
  let saved = false;
  let oldImage = '';

  try {
    const food = await Food.findById(req.params.id);
    if (!food) {
      if (req.file) deleteImage(`/uploads/${req.file.filename}`);
      return res.status(404).json({ message: 'Food item not found' });
    }

    oldImage = food.image;
    Object.assign(food, req.body);
    if (req.body.price !== undefined) food.price = Number(req.body.price);
    if (req.file) food.image = `/uploads/${req.file.filename}`;

    await food.save();
    saved = true;

    if (req.file && oldImage) deleteImage(oldImage);
    res.json(await food.populate('restaurant', 'name city'));
  } catch (error) {
    if (req.file && !saved) deleteImage(`/uploads/${req.file.filename}`);
    res.status(saved ? 500 : 400).json({ message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const food = await Food.findByIdAndDelete(req.params.id);
    if (!food) return res.status(404).json({ message: 'Food item not found' });
    if (food.image) deleteImage(food.image);
    res.json({ message: 'Food item deleted' });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;
