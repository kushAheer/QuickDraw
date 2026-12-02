import test from "node:test";
import assert from "node:assert/strict";
import { createQuestionController } from "./question.controller.js";

const response = () => ({
	statusCode: null,
	payload: null,
	status(code) {
		this.statusCode = code;
		return this;
	},
	json(payload) {
		this.payload = payload;
		return this;
	},
});
const question = {
	id: 4,
	practice_database_id: 1,
	title: "Patient count",
	slug: "patient-count",
	description: "Count patients",
	difficulty: "EASY",
	explanation: "Use COUNT",
	hints: "COUNT(*)",
	rating: 0,
	reference_query: "SELECT 2 AS count",
	evaluation_type: "ORDERED",
	expected_columns: "count",
	time_limit_ms: 1000,
	memory_limit_ms: 1024,
};

test("question creation verifies its reference query with the SQL engine", async () => {
	const calls = [];
	const controller = createQuestionController({
		executeQuery: async (request) => {
			calls.push(request);
			return {
				status: "SUCCESS",
				result: { columns: ["count"], rows: [{ count: 2 }] },
			};
		},
		prismaClient: {
			Questions: { create: async ({ data }) => ({ id: 1, ...data }) },
		},
	});
	const res = response();
	await controller.createQuestion({ body: question }, res);
	assert.equal(res.statusCode, 201);
	assert.deepEqual(calls[0], {
		databaseName: "hospital",
		query: question.reference_query,
		timeoutMs: 1000,
	});
});

test("submission uses the reference result and SQL engine evaluator before storing", async () => {
	const evaluatorCalls = [];
	const controller = createQuestionController({
		prismaClient: {
			Questions: { findUnique: async () => question },
			Submissions: { create: async ({ data }) => ({ id: 9, ...data }) },
		},
		executeQuery: async () => ({
			status: "SUCCESS",
			result: { columns: ["count"], rows: [{ count: 2 }] },
		}),
		evaluateQuery: async (request) => {
			evaluatorCalls.push(request);
			return {
				status: "SUCCESS",
				executionTimeMs: 12,
				result: { columns: ["count"], rows: [{ count: 2 }] },
				evaluation: { accepted: true },
			};
		},
	});
	const res = response();
	await controller.submitQuestion(
		{
			params: { id: "4" },
			body: { user_id: 3, submitted_query: "SELECT 2 AS count" },
		},
		res,
	);
	assert.equal(res.statusCode, 201);
	assert.equal(res.payload.submission.status, "ACCEPTED");
	assert.deepEqual(evaluatorCalls[0].expectedResult, {
		columns: ["count"],
		rows: [{ count: 2 }],
	});
	assert.equal(evaluatorCalls[0].databaseName, "hospital");
});
