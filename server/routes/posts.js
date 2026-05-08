const express = require('express');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

module.exports = (db) => {
  const router = express.Router();

  // Configure multer for image uploads
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadsDir = path.join(__dirname, '../../uploads');
      if (!fs.existsSync(uploadsDir)) {
        fs.mkdirSync(uploadsDir, { recursive: true });
      }
      cb(null, uploadsDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
      cb(null, 'post-' + uniqueSuffix + path.extname(file.originalname));
    }
  });

  const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
    fileFilter: (req, file, cb) => {
      const allowedTypes = /jpeg|jpg|png|gif|webp/;
      const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
      const mimetype = allowedTypes.test(file.mimetype);
      
      if (extname && mimetype) {
        return cb(null, true);
      }
      cb(new Error('Only image files are allowed'));
    }
  });

  // Middleware to verify admin authentication
  const verifyToken = (req, res, next) => {
    const token = req.headers.authorization?.replace('Bearer ', '');
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'clompute-jwt-secret-2024');
      const session = db.prepare('SELECT * FROM sessions WHERE session_token = ? AND expires_at > datetime("now")').get(token);
      
      if (!session) {
        return res.status(401).json({ error: 'Invalid session' });
      }

      req.user = decoded;
      next();
    } catch (e) {
      res.status(401).json({ error: 'Invalid token' });
    }
  };

  // Get all published posts (public)
  router.get('/', (req, res) => {
    const { status = 'published', page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const posts = db.prepare(`
      SELECT id, title, slug, excerpt, featured_image, status, created_at, updated_at
      FROM posts 
      WHERE status = ?
      ORDER BY created_at DESC
      LIMIT ? OFFSET ?
    `).all(status, parseInt(limit), parseInt(offset));

    const total = db.prepare('SELECT COUNT(*) as total FROM posts WHERE status = ?').get(status).total;

    res.json({
      posts,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  });

  // Get all posts (admin only)
  router.get('/admin/all', verifyToken, (req, res) => {
    const { status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    let query = 'SELECT * FROM posts';
    let countQuery = 'SELECT COUNT(*) as total FROM posts';
    const params = [];

    if (status) {
      query += ' WHERE status = ?';
      countQuery += ' WHERE status = ?';
      params.push(status);
    }

    query += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';
    params.push(parseInt(limit), parseInt(offset));

    const posts = db.prepare(query).all(...params);
    const total = db.prepare(countQuery).get(status ? status : []).total;

    res.json({
      posts,
      total,
      page: parseInt(page),
      totalPages: Math.ceil(total / limit)
    });
  });

  // Get single post by slug (public)
  router.get('/:slug', (req, res) => {
    const { slug } = req.params;
    const post = db.prepare('SELECT * FROM posts WHERE slug = ? AND status = ?').get(slug, 'published');
    
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    res.json(post);
  });

  // Create new post (admin only)
  router.post('/', verifyToken, upload.single('featured_image'), (req, res) => {
    const { title, content, excerpt, status = 'draft' } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    // Generate slug from title
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    // Check if slug already exists
    const existingPost = db.prepare('SELECT id FROM posts WHERE slug = ?').get(slug);
    const finalSlug = existingPost ? `${slug}-${Date.now()}` : slug;

    const featuredImage = req.file ? `/uploads/${req.file.filename}` : null;

    try {
      const result = db.prepare(`
        INSERT INTO posts (title, slug, content, excerpt, featured_image, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(title, finalSlug, content, excerpt || '', featuredImage, status);

      res.json({
        success: true,
        message: 'Post created successfully',
        post_id: result.lastInsertRowid,
        slug: finalSlug
      });
    } catch (error) {
      console.error('Error creating post:', error);
      res.status(500).json({ error: 'Failed to create post' });
    }
  });

  // Update post (admin only)
  router.put('/:id', verifyToken, upload.single('featured_image'), (req, res) => {
    const { id } = req.params;
    const { title, content, excerpt, status } = req.body;

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content are required' });
    }

    const existingPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!existingPost) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Generate slug from title
    const slug = title.toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const featuredImage = req.file ? `/uploads/${req.file.filename}` : existingPost.featured_image;

    try {
      db.prepare(`
        UPDATE posts 
        SET title = ?, slug = ?, content = ?, excerpt = ?, featured_image = ?, status = ?, updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `).run(title, slug, content, excerpt || '', featuredImage, status || existingPost.status, id);

      res.json({
        success: true,
        message: 'Post updated successfully'
      });
    } catch (error) {
      console.error('Error updating post:', error);
      res.status(500).json({ error: 'Failed to update post' });
    }
  });

  // Delete post (admin only)
  router.delete('/:id', verifyToken, (req, res) => {
    const { id } = req.params;

    const existingPost = db.prepare('SELECT * FROM posts WHERE id = ?').get(id);
    if (!existingPost) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Delete featured image if exists
    if (existingPost.featured_image) {
      const imagePath = path.join(__dirname, '../../', existingPost.featured_image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }

    db.prepare('DELETE FROM posts WHERE id = ?').run(id);

    res.json({
      success: true,
      message: 'Post deleted successfully'
    });
  });

  return router;
};