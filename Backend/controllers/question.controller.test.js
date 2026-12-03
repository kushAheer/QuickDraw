import test from "node:test";
import assert from "node:assert/strict";
import { createQuestionController } from "./question.controller.js";
import {
	createQuestionService,
	toSubmissionStatus,
} from "../services/question.service.js";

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
const controllerFor = ({ prismaClient, executeQuery, evaluateQuery }) =>
	createQuestionController({
		questionService: createQuestionService({
			prismaClient,
			executeQuery,
			evaluateQuery,
		}),
	});

test("question creation verifies its reference query with the SQL engine", async () => {
	const calls = [];
	const controller = controllerFor({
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

test("question creation rejects a difficulty the schema does not support", async () => {
	const controller = controllerFor({
		executeQuery: async () => ({ status: "SUCCESS" }),
		prismaClient: { Questions: { create: async () => question } },
	});
	const res = response();
	await controller.createQuestion(
		{ body: { ...question, difficulty: "EXPERT" } },
		res,
	);
	assert.equal(res.statusCode, 400);
	assert.match(res.payload.message, /difficulty/);
});

test("submission uses the reference result and SQL engine evaluator before storing", async () => {
	const evaluatorCalls = [];
	const stored = [];
	const controller = controllerFor({
		prismaClient: {
			Questions: { findUnique: async () => question },
			Submissions: {
				create: async ({ data }) => {
					stored.push(data);
					return { id: 9, ...data };
				},
			},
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
			user: { user_id: 3 },
			body: { submitted_query: "SELECT 2 AS count" },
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
	assert.equal(stored[0].user_id, 3);
});

test("submission is rejected when the auth middleware did not attach a user", async () => {
	const controller = createQuestionController({
		questionService: {
			submitQuery: async () => {
				throw new Error("submitQuery must not run without a user");
			},
		},
	});
	const res = response();
	await controller.submitQuestion(
		{ params: { id: "4" }, body: { user_id: 3, submitted_query: "SELECT 1" } },
		res,
	);
	assert.equal(res.statusCode, 401);
});

test("engine failures map onto statuses the submissions table accepts", () => {
	assert.equal(toSubmissionStatus({ status: "SUCCESS", evaluation: { accepted: true } }), "ACCEPTED");
	assert.equal(toSubmissionStatus({ status: "SUCCESS", evaluation: { accepted: false } }), "WRONG_ANSWER");
	assert.equal(toSubmissionStatus({ status: "SYNTAX_ERROR" }), "COMPILE_ERROR");
	assert.equal(toSubmissionStatus({ status: "VALIDATION_ERROR" }), "COMPILE_ERROR");
	assert.equal(toSubmissionStatus({ status: "TIME_LIMIT_EXCEEDED" }), "TIME_LIMIT_EXCEEDED");
	assert.equal(toSubmissionStatus({ status: "RUNTIME_ERROR" }), "RUNTIME_ERROR");
});
