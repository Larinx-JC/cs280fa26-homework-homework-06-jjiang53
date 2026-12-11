import type { Context } from "hono";

type ValidationResult = {
    success: boolean;
    error?: { issues: { path: PropertyKey[]; message: string }[] };
};

// Use the same response shape for body, path, and query validation failures.
export function validationHook(result: ValidationResult, c: Context) {
    if (!result.success) {
        return c.json(
            {
                error: "Validation failed",
                // Each issue identifies the invalid field and explains its constraint.
                details: result.error?.issues.map((issue) => ({
                    path: issue.path.map(String),
                    message: issue.message,
                })),
            },
            400,
        );
    }
}
