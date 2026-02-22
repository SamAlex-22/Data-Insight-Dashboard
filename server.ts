import express from 'express';
import { createServer as createViteServer } from 'vite';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import cors from 'cors';

const app = express();
const PORT = 3000;

// Security: Ensure storage directory exists
const uploadDir = path.join(process.cwd(), 'customer_data');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Security: Configure Multer with limits and file filtering
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Security: Sanitize filename to prevent path traversal
    const safeName = Date.now() + '-' + file.originalname.replace(/[^a-zA-Z0-9.]/g, '_');
    cb(null, safeName);
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Security: Only allow CSV files
    if (file.mimetype === 'text/csv' || file.originalname.endsWith('.csv')) {
      cb(null, true);
    } else {
      cb(new Error('Only CSV files are allowed'));
    }
  }
});

app.use(cors());
app.use(express.json());

// API Routes
app.post('/api/upload', upload.single('file'), (req, res) => {
  const file = req.file as Express.Multer.File;
  if (!file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  
  try {
    const filePath = path.join(uploadDir, file.filename);
    const content = fs.readFileSync(filePath, 'utf-8');
    res.json({ 
      message: 'File uploaded successfully', 
      filename: file.filename,
      content: content 
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to process file' });
  }
});

// Vite middleware for development
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
