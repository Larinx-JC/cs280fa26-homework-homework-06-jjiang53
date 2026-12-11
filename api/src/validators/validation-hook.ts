import type { Context } from "hono";

type ValidationResult = {
    success: boolean;
    error?: {
        issues: {
            path: PropertyKey[];
            message: string;
        }[];
    };
};

// Share the same error format across body, path, and query validation.
export function validationHook(result: ValidationResult, c: Context) {
    if (!result.success) {
        const issues = result.error?.issues ?? [];

        // Include the field name so the frontend can display a useful message.
        const message = issues
            .map((issue) => {
                const field = issue.path.map(String).join(".");
                return field
                    ? `${field}: ${issue.message}`
                    : issue.message;
            })
            .join("; ");

        return c.json(
            {
                success: false,
                message: message || "Validation failed",
                data: null,
                meta: {
                    issues,
                    name: "ZodError",
                },
            },
            400,
        );
    }
}