export class SubmissionQueueFullError extends Error {
	constructor(message = "The submission queue is full") {
		super(message);
		this.name = "SubmissionQueueFullError";
	}
}

const positiveIntegerFrom = (value, fallback) => {
	const parsed = Number(value);
	return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
};

// A small in-process queue. Submissions arrive in bursts but the SQL engine can
// only evaluate a handful at a time, so jobs wait here instead of opening an
// unbounded number of practice-database connections.
export const createSubmissionQueue = ({
	concurrency = positiveIntegerFrom(process.env.SUBMISSION_QUEUE_CONCURRENCY, 4),
	maxPending = positiveIntegerFrom(process.env.SUBMISSION_QUEUE_MAX_PENDING, 1000),
} = {}) => {
	const waiting = [];
	const idleWaiters = [];
	let active = 0;

	const resolveIdleWaiters = () => {
		if (active > 0 || waiting.length > 0) return;
		for (const resolve of idleWaiters.splice(0)) resolve();
	};

	const runNext = () => {
		while (active < concurrency && waiting.length > 0) {
			const { task, resolve, reject } = waiting.shift();
			active += 1;
			Promise.resolve()
				.then(task)
				// Every job settles through its own promise; a rejected task is
				// handed to its caller instead of breaking the worker loop.
				.then(resolve, reject)
				.finally(() => {
					active -= 1;
					runNext();
					resolveIdleWaiters();
				});
		}
		resolveIdleWaiters();
	};

	const hasCapacity = () => waiting.length < maxPending;

	const enqueue = (task) => {
		if (typeof task !== "function")
			return Promise.reject(new TypeError("A queue task must be a function"));
		if (!hasCapacity()) return Promise.reject(new SubmissionQueueFullError());

		const result = new Promise((resolve, reject) => {
			waiting.push({ task, resolve, reject });
		});
		runNext();
		return result;
	};

	const onIdle = () => {
		if (active === 0 && waiting.length === 0) return Promise.resolve();
		return new Promise((resolve) => idleWaiters.push(resolve));
	};

	return {
		enqueue,
		hasCapacity,
		onIdle,
		stats: () => ({
			waiting: waiting.length,
			active,
			concurrency,
			maxPending,
		}),
		get concurrency() {
			return concurrency;
		},
		get maxPending() {
			return maxPending;
		},
	};
};

let defaultQueue;

export const getSubmissionQueue = () => {
	if (!defaultQueue) defaultQueue = createSubmissionQueue();
	return defaultQueue;
};
