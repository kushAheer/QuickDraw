import executeQuery from "./executor.js";
import { normalizeDatabaseName } from "./connection_manager.js";
import evaluateResult from "./evaluator.js";
import { normalizeResult } from "./result_normalizer.js";
import validateQuery, { QueryValidationError } from "./validator.js";

export const classifyQueryError = (error) => {
	if (error instanceof QueryValidationError) {
		return { status: "VALIDATION_ERROR", message: error.message };
	}
    if (error?.code === "57014" || error?.message?.toLowerCase().includes("timeout")) {
        return { status: "TIME_LIMIT_EXCEEDED", message: "The query exceeded the execution time limit" };
    }
    if (error?.code?.startsWith("42")) {
        return { status: "SYNTAX_ERROR", message: error.message };
    }
    return { status: "RUNTIME_ERROR", message: error?.message ?? "Query execution failed" };
};

export const runQuery = async ({ databaseName, query, params = [], timeoutMs } = {}) => {
    const startedAt = performance.now();
    try {
        const validQuery = validateQuery(query, params);
        const result = await executeQuery(normalizeDatabaseName(databaseName), validQuery, params, { timeoutMs });
        return {
            status: "SUCCESS",
            result: normalizeResult(result),
            executionTimeMs: Math.round(performance.now() - startedAt),
        };
    } catch (error) {
        return {
            ...classifyQueryError(error),
            result: null,
            executionTimeMs: Math.round(performance.now() - startedAt),
        };
    }
};

export const evaluateSubmission = async ({ expectedResult, orderMatters = true, ...request } = {}) => {
	const outcome = await runQuery(request);
	if (outcome.status !== "SUCCESS" || expectedResult === undefined) return outcome;

	return { ...outcome, evaluation: evaluateResult(outcome.result, expectedResult, { orderMatters }) };
};
