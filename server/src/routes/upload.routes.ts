import { Router } from 'express';
import { upload } from '../middlewares/upload.middleware.js';
import { uploadRateLimiter } from '../middlewares/rateLimit.middleware.js';
import { uploadController } from '../controllers/upload.controller.js';

const router = Router();

router.post(
  '/',
  uploadRateLimiter,
  upload.single('image'),
  uploadController.uploadImage.bind(uploadController)
);

export default router;

