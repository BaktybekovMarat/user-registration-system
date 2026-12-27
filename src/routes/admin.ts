import express, { Request, Response } from "express";
import { authorize } from "../middleware/authorize.js";
import { authenticateToken } from "../middleware/authenticate.js";
import { getUser, getUsers, updateUser } from "../services/adminService.js";
import { body, validationResult } from "express-validator";

const router = express.Router();

router.use(authenticateToken, authorize("admin"));
router.get("/users", async (_req: Request, res: Response) => {
  const result = await getUsers();
  if (!result.success) {
    return res.status(404).json(result);
  }
  return res.status(200).json(result);
});

router.get("/users/:id", async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const result = await getUser(id);
  if (!result.success) {
    return res.status(404).json(result);
  }
  return res.status(200).json(result);
});

router.patch(
  "/users/:id",
  [
    body("profile")
      .isObject()
      .withMessage("Profile must be an object"),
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
    const id = String(req.params.id);
    const updateData = req.body.profile;
    const result = await updateUser(id, updateData);
    if (!result.success) {
      return res.status(404).json(result);
    }
    return res.status(200).json(result);
  },
);

export default router;
