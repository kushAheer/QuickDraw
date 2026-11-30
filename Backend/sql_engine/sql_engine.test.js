import test from "node:test";
import assert from "node:assert/strict";
import { evaluateResult } from "./evaluator.js";
import { normalizeResult } from "./result_normalizer.js";
import validateQuery from "./validator.js";

test("validator permits a parameterized SELECT", () => {
    assert.equal(validateQuery("SELECT * FROM users WHERE id = $1", [7]), "SELECT * FROM users WHERE id = $1");
});

test("validator rejects writes and multiple statements", () => {
    assert.throws(() => validateQuery("SELECT 1; DELETE FROM users"));
    assert.throws(() => validateQuery("SELECT * FROM users FOR UPDATE"));
});

test("normalizer makes database values JSON-safe", () => {
    assert.deepEqual(normalizeResult({ columns: ["created", "id"], rows: [{ created: new Date("2026-01-01T00:00:00Z"), id: 1n }] }), {
        columns: ["created", "id"],
        rows: [{ created: "2026-01-01T00:00:00.000Z", id: "1" }],
        rowCount: 1,
    });
});

test("evaluator can ignore row order", () => {
    const expected = { columns: ["id"], rows: [{ id: 1 }, { id: 2 }] };
    const actual = { columns: ["id"], rows: [{ id: 2 }, { id: 1 }] };
    assert.equal(evaluateResult(actual, expected, { orderMatters: false }).accepted, true);
    assert.equal(evaluateResult(actual, expected).accepted, false);
});
