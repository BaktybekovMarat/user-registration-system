type Priority = "low" | "medium" | "high";

interface Todo {
  text: string;
  completed: boolean;
  priority?: Priority;
  dueDate?: Date;
  userId: string;
  createdAt: Date;
  updatedAt?: Date;
}

interface CreateTodoInput {
  text: string;
  priority?: Priority;
  dueDate?: Date;
}

interface UpdateTodoInput {
  text?: string;
  completed?: boolean;
  priority?: Priority;
  dueDate?: Date;
}

interface TodoFilter {
  userId: string;
  completed?: boolean;
  priority?: Priority;
}

interface PaginationQuery {
  page?: string;
  limit?: string;
  completed?: string;
  priority?: string;
}

interface ValidatedPaginationQuery {
  page?: number;
  limit?: number;
  completed?: "true" | "false";
  priority?: Priority;
}

interface TodosResult {
  items: Todo[];
  page: number;
  limit: number;
  total: number;
}

interface TodoStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
}

type ApiResponse<T> =
  | {
      success: true;
      data: T;
    }
  | {
      success: false;
      error: string;
      message?: string;
    };

interface ValidationDetail {
  field: string;
  message: string;
  value: unknown;
}

interface ValidationLocals {
  details?: ValidationDetail[];
}

export type {
  Priority,
  Todo,
  CreateTodoInput,
  UpdateTodoInput,
  TodoFilter,
  PaginationQuery,
  ValidatedPaginationQuery,
  TodosResult,
  TodoStats,
  ApiResponse,
  ValidationDetail,
  ValidationLocals,
};