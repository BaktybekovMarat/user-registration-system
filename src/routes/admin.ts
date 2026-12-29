import express, {
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { authenticateToken, requireRole } from "../middleware/auth.js";
import {
  getUsers,
  updateUserRole,
  updateUserStatus,
  getStatistics,
  getUserTodos,
} from "../services/adminService.js";
import { AdminPagination, AdminUsersQuery } from "../types/adminTypes.js";
import {
  body,
  param,
  query,
  matchedData,
  validationResult,
} from "express-validator";
import { rateLimit } from "express-rate-limit";

const router = express.Router();

router.use(authenticateToken, requireRole("admin"));

const adminWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: "TOO_MANY_REQUESTS",
    message: "Too many requests, please try again later",
  },
});

const paginationValidation = [
  query("page")
    .optional()
    .isString()
    .bail()
    .isInt({ min: 1, max: 100000 })
    .toInt(),

  query("limit")
    .optional()
    .isString()
    .bail()
    .isInt({ min: 1, max: 100 })
    .toInt(),
];

function validateRequest(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const errors = validationResult(req);

  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      error: "VALIDATION_ERROR",
      message: "Validation failed",
    });
    return;
  }

  next();
}

router.get(
  "/users",
  [
    ...paginationValidation,

    query("search").optional().isString().bail().trim().isLength({ max: 100 }),

    query("role").optional().isString().bail().isIn(["user", "admin"]),

    query("status").optional().isString().bail().isIn(["active", "inactive"]),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const query = matchedData<AdminUsersQuery>(req, {
      locations: ["query"],
    });

    const result = await getUsers(query);

    res.status(200).json(result);
  },
);

router.put(
  "/users/:id/role",
  adminWriteLimiter,
  [
    param("id").isMongoId(),

    body("role").isString().bail().isIn(["user", "admin"]),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const id = String(req.params.id).toLowerCase();

    if (id === req.user!.id.toLowerCase()) {
      res.status(403).json({
        success: false,
        error: "CANNOT_CHANGE_OWN_ROLE",
        message: "You cannot change your own role",
      });
      return;
    }

    const { role } = matchedData<{
      role: "user" | "admin";
    }>(req, {
      locations: ["body"],
    });

    const result = await updateUserRole(id, role);

    if (!result.success) {
      res.status(404).json(result);
      return;
    }

    res.status(200).json(result);
  },
);

router.put(
  "/users/:id/status",
  adminWriteLimiter,
  [
    param("id").isMongoId(),

    body("isActive").custom((value: unknown) => typeof value === "boolean"),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const id = String(req.params.id).toLowerCase();

    const { isActive } = matchedData<{
      isActive: boolean;
    }>(req, {
      locations: ["body"],
    });

    if (id === req.user!.id.toLowerCase() && isActive === false) {
      res.status(403).json({
        success: false,
        error: "CANNOT_DEACTIVATE_SELF",
        message: "You cannot deactivate your own account",
      });
      return;
    }

    const result = await updateUserStatus(id, isActive);

    if (!result.success) {
      res.status(404).json(result);
      return;
    }

    res.status(200).json(result);
  },
);

router.get("/statistics", async (_req: Request, res: Response) => {
  const result = await getStatistics();

  res.status(200).json(result);
});

router.get(
  "/users/:id/todos",
  [param("id").isMongoId(), ...paginationValidation],
  validateRequest,
  async (req: Request, res: Response) => {
    const id = String(req.params.id);

    const query = matchedData<AdminPagination>(req, {
      locations: ["query"],
    });

    const result = await getUserTodos(id, query);

    if (!result.success) {
      res.status(404).json(result);
      return;
    }

    res.status(200).json(result);
  },
);

export default router;
