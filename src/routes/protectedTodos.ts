import express, { Request, Response, NextFunction } from "express";
import {
  body,
  query,
  param,
  matchedData,
  validationResult,
} from "express-validator";
import { authenticateToken, requireEmailVerified } from "../middleware/auth.js";
import { TodoModel } from "../models/Todo.js";
import type {
  CreateTodoInput,
  UpdateTodoInput,
  TodoFilter,
  ValidatedPaginationQuery,
  TodoStats,
} from "../types/todoTypes.js";

const router = express.Router();

router.use(authenticateToken, requireEmailVerified);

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
  "/",
  [
    query("page")
      .optional()
      .isString()
      .bail()
      .isInt({ min: 1, max: 10000 })
      .toInt(),

    query("limit")
      .optional()
      .isString()
      .bail()
      .isInt({ min: 1, max: 100 })
      .toInt(),

    query("completed").optional().isString().bail().isIn(["true", "false"]),

    query("priority")
      .optional()
      .isString()
      .bail()
      .isIn(["low", "medium", "high"]),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const query = matchedData<ValidatedPaginationQuery>(req, {
      locations: ["query"],
    });

    const filter: TodoFilter = {
      userId: req.user!.id,
    };

    if (query.completed !== undefined) {
      filter.completed = query.completed === "true";
    }

    if (query.priority !== undefined) {
      filter.priority = query.priority;
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 10;
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      TodoModel.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit),

      TodoModel.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      data: { items, page, limit, total },
    });
  },
);

router.post(
  "/",
  [
    body("text").isString().bail().trim().isLength({ min: 1, max: 500 }),

    body("priority")
      .optional()
      .isString()
      .bail()
      .isIn(["low", "medium", "high"]),

    body("dueDate")
      .optional()
      .isString()
      .bail()
      .isISO8601({ strict: true })
      .toDate(),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const input = matchedData<CreateTodoInput>(req, {
      locations: ["body"],
    });

    const todo = await TodoModel.create({
      text: input.text,
      priority: input.priority,
      dueDate: input.dueDate,
      userId: req.user!.id,
    });

    res.status(201).json({
      success: true,
      data: {
        id: todo._id.toString(),
        text: todo.text,
        userId: todo.userId,
      },
    });
  },
);

router.put(
  "/:id",
  [
    param("id").isMongoId(),

    body("text")
      .optional()
      .isString()
      .bail()
      .trim()
      .isLength({ min: 1, max: 500 }),

    body("completed")
      .optional()
      .custom((value: unknown) => typeof value === "boolean"),

    body("priority")
      .optional()
      .isString()
      .bail()
      .isIn(["low", "medium", "high"]),

    body("dueDate")
      .optional()
      .isString()
      .bail()
      .isISO8601({ strict: true })
      .toDate(),
  ],
  validateRequest,
  async (req: Request, res: Response) => {
    const update = matchedData<UpdateTodoInput>(req, {
      locations: ["body"],
    });

    if (Object.keys(update).length === 0) {
      res.status(400).json({
        success: false,
        error: "EMPTY_UPDATE",
        message: "Provide at least one field to update",
      });
      return;
    }

    const todo = await TodoModel.findOneAndUpdate(
      {
        _id: req.params.id,
        userId: req.user!.id,
      },
      { $set: update },
      {
        returnDocument: "after",
        runValidators: true,
      },
    );

    if (!todo) {
      res.status(404).json({
        success: false,
        error: "TODO_NOT_FOUND",
        message: "Todo not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      data: todo,
    });
  },
);

router.delete(
  "/:id",
  param("id").isMongoId(),
  validateRequest,
  async (req: Request, res: Response) => {
    const todo = await TodoModel.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.id,
    });

    if (!todo) {
      res.status(404).json({
        success: false,
        error: "TODO_NOT_FOUND",
        message: "Todo not found",
      });
      return;
    }

    res.status(204).end();
  },
);

router.get("/stats", async (req: Request, res: Response) => {
  const userId = req.user!.id;

  const [total, completed, overdue] = await Promise.all([
    TodoModel.countDocuments({ userId }),

    TodoModel.countDocuments({
      userId,
      completed: true,
    }),

    TodoModel.countDocuments({
      userId,
      completed: false,
      dueDate: { $lt: new Date() },
    }),
  ]);

  const stats: TodoStats = {
    total,
    completed,
    pending: total - completed,
    overdue,
  };

  res.status(200).json({
    success: true,
    data: stats,
  });
});

export default router;
