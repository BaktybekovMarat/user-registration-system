import express, { Request, Response } from "express";
import { authenticateToken } from "../middleware/authenticate.js";
import { updateProfile, getProfile } from "../services/meService.js";
import { body, validationResult } from "express-validator";

const router = express.Router();
router.use(authenticateToken);
router.patch(
  "/",
  [
    body("profile").isObject().withMessage("Profile must be an object"),
    body("profile.firstName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 })
      .withMessage("First name must be 2-20 characters"),

    body("profile.lastName")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 2, max: 20 })
      .withMessage("Last name must be 2-20 characters"),

    body("profile.bio")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ max: 200 })
      .withMessage("Bio must not exceed 200 characters"),
  ],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array().map((error) => error.msg),
      });
    }

    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, error: "Fields not exists" });
    }
    const { id } = req.user;
    const updateData = req.body.profile;
    const result = await updateProfile(id, updateData);

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.status(200).json(result);
  },
);

router.get("/", async (req: Request, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: "Unauthorized" });
  }
  const { id } = req.user;

  const result = await getProfile(id);

  if (!result.success) {
    return res.status(404).json(result);
  }
  return res.status(200).json(result);
});

export default router;
