const cloudinary = require('cloudinary').v2;
const multer = require('multer');
const { Readable } = require('stream');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Upload buffer vers Cloudinary (sans multer-storage-cloudinary)
const uploadToCloudinary = (buffer, options) => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error) return reject(error);
      resolve(result);
    });
    Readable.from(buffer).pipe(uploadStream);
  });
};

const UPLOAD_CONFIGS = {
  avatar: {
    folder: 'wahonu/avatars',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 300, height: 300, crop: 'fill', gravity: 'face' }],
  },
  logo: {
    folder: 'wahonu/shops/logos',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 400, height: 400, crop: 'fill' }],
  },
  banner: {
    folder: 'wahonu/shops/banners',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 1200, height: 400, crop: 'fill' }],
  },
  product: {
    folder: 'wahonu/products',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    transformation: [{ width: 800, height: 800, crop: 'limit', quality: 'auto' }],
  },
};

const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Format non supporté. Utilisez JPG, PNG ou WebP.'), false);
  }
};

const limits = { fileSize: 5 * 1024 * 1024 };

const uploadRaw = multer({ storage: multer.memoryStorage(), fileFilter, limits });

const createUploadMiddleware = (fieldName, configKey) => {
  return [
    uploadRaw.single(fieldName),
    async (req, res, next) => {
      if (!req.file) return next();
      try {
        const result = await uploadToCloudinary(req.file.buffer, UPLOAD_CONFIGS[configKey]);
        req.file.path = result.secure_url;
        req.file.cloudinary_id = result.public_id;
        next();
      } catch (error) {
        console.error('Cloudinary upload error:', error);
        res.status(500).json({ success: false, message: "Erreur lors de l'upload de l'image." });
      }
    },
  ];
};

module.exports = {
  cloudinary,
  uploadToCloudinary,
  uploadAvatar:  { single: (field) => createUploadMiddleware(field || 'avatar',  'avatar')  },
  uploadLogo:    { single: (field) => createUploadMiddleware(field || 'logo',    'logo')    },
  uploadBanner:  { single: (field) => createUploadMiddleware(field || 'banner',  'banner')  },
  uploadProduct: { single: (field) => createUploadMiddleware(field || 'image',   'product') },
};