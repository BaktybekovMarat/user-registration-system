import express, { Request, Response } from "express";
import {
  authenticateToken,
  requireEmailVerified,
} from "../middleware/auth.js";
import {
  updateProfile,
  getProfile,
  getPublicProfile,
} from "../services/profileService.js";
import {
  body,
  param,
  validationResult,
  matchedData,
  checkExact,
} from "express-validator";
import type { UpdateProfileData } from "../types/userTypes.js";

const router = express.Router();

router.get(
  "/",
  authenticateToken,
  async (req: Request, res: Response) => {
    const result = await getProfile(req.user!.id);

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  },
);

router.put(
  "/",
  authenticateToken,
  requireEmailVerified,
  [
    body("firstName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 }),

    body("lastName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 }),

    body("bio")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ max: 200 }),

    checkExact([], { locations: ["body"] }),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: "VALIDATION_ERROR",
        message: "Validation failed",
      });
    }

    const updateData = matchedData<UpdateProfileData>(req, {
      locations: ["body"],
    });

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        error: "EMPTY_UPDATE",
        message: "Provide at least one field to update",
      });
    }

    const result = await updateProfile(
      req.user!.id,
      updateData,
    );

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  },
);

router.get(
  "/:id",
  param("id").isMongoId(),
  async (req: Request, res: Response) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        error: "INVALID_ID",
        message: "Invalid user ID",
      });
    }

    const result = await getPublicProfile(
      String(req.params.id),
    );

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  },
);

export default router;
