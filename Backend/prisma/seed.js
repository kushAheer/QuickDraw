import "dotenv/config";
import { getPrismaClient } from "../utils/prisma.utils.js";
import { runQuery } from "../sql_engine/index.js";
import { toPracticeDatabaseName } from "../services/question.service.js";

// Rows are looked up by slug, so running the seed again refreshes the sample
// questions instead of duplicating them.
const QUESTIONS = [
	{
		practice_database_id: 1,
		difficulty: "EASY",
		title: "List every department",
		slug: "hospital-easy-list-departments",
		description: "Return the id, name and floor of every hospital department, ordered by id.",
		explanation:
			"A plain SELECT over the departments table, ordered by its primary key.",
		hints: "Select id, name and floor from departments.\nAdd ORDER BY id.",
		reference_query: "SELECT id, name, floor FROM departments ORDER BY id",
		evaluation_type: "ORDERED",
		expected_columns: "id,name,floor",
		time_limit_ms: 1000,
	},
	{
		practice_database_id: 1,
		difficulty: "EASY",
		title: "Count all patients",
		slug: "hospital-easy-count-patients",
		description: "Return how many patients are registered in the hospital database.",
		explanation: "COUNT(*) counts every row in the patients table.",
		hints: "Use COUNT(*).\nGive the result an alias such as patient_count.",
		reference_query: "SELECT COUNT(*) AS patient_count FROM patients",
		evaluation_type: "ORDERED",
		expected_columns: "patient_count",
		time_limit_ms: 1000,
	},
	{
		practice_database_id: 1,
		difficulty: "EASY",
		title: "Active doctors by name",
		slug: "hospital-easy-active-doctors",
		description:
			"List the first name, last name and consultation fee of active doctors, sorted by last name then first name, at most 20 rows.",
		explanation: "Filter on the is_active flag before sorting by both name columns.",
		hints:
			"Add WHERE is_active = TRUE.\nOrder by last_name, then first_name.\nLimit the result to 20 rows.",
		reference_query:
			"SELECT first_name, last_name, consultation_fee FROM doctors WHERE is_active = TRUE ORDER BY last_name, first_name LIMIT 20",
		evaluation_type: "ORDERED",
		expected_columns: "first_name,last_name,consultation_fee",
		time_limit_ms: 1000,
	},
	{
		practice_database_id: 1,
		difficulty: "EASY",
		title: "Ten most expensive beds",
		slug: "hospital-easy-expensive-beds",
		description: "Return the bed number and daily rate of the ten most expensive beds.",
		explanation: "Sort by daily_rate descending and keep the first ten rows.",
		hints: "Use ORDER BY daily_rate DESC.\nAdd LIMIT 10.",
		reference_query:
			"SELECT bed_number, daily_rate FROM beds ORDER BY daily_rate DESC LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "bed_number,daily_rate",
		time_limit_ms: 1000,
	},
	{
		practice_database_id: 2,
		difficulty: "EASY",
		title: "Ten most expensive products",
		slug: "ecommerce-easy-expensive-products",
		description: "Return the name and base price of the ten most expensive products in the shop.",
		explanation: "Order products by base_price descending and keep the first ten.",
		hints: "Sort on base_price in descending order.\nUse LIMIT 10.",
		reference_query:
			"SELECT name, base_price FROM products ORDER BY base_price DESC LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "name,base_price",
		time_limit_ms: 1000,
	},
	{
		practice_database_id: 1,
		difficulty: "MEDIUM",
		title: "Patients per city",
		slug: "hospital-medium-patients-per-city",
		description:
			"Return each city with the number of registered patients, most patients first and ties broken by city name.",
		explanation: "GROUP BY city counts the patients in each city.",
		hints:
			"Group the patients table by city.\nCount the rows in each group with COUNT(*).\nOrder by the count descending, then by city.",
		reference_query:
			"SELECT city, COUNT(*) AS patient_count FROM patients GROUP BY city ORDER BY patient_count DESC, city",
		evaluation_type: "ORDERED",
		expected_columns: "city,patient_count",
		time_limit_ms: 2000,
	},
	{
		practice_database_id: 1,
		difficulty: "MEDIUM",
		title: "Completed appointments per doctor",
		slug: "hospital-medium-appointments-per-doctor",
		description:
			"For doctors with completed appointments, return the name and number of completed visits, highest first, at most ten rows.",
		explanation:
			"Join appointments to doctors, keep completed rows, then group by the doctor.",
		hints:
			"Join doctors on appointments.doctor_id.\nFilter WHERE status = 'COMPLETED'.\nGroup by the doctor's id and name columns.",
		reference_query:
			"SELECT d.first_name, d.last_name, COUNT(*) AS completed_visits FROM appointments a JOIN doctors d ON d.id = a.doctor_id WHERE a.status = 'COMPLETED' GROUP BY d.id, d.first_name, d.last_name ORDER BY completed_visits DESC, d.last_name LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "first_name,last_name,completed_visits",
		time_limit_ms: 2000,
	},
	{
		practice_database_id: 1,
		difficulty: "MEDIUM",
		title: "Average consultation fee per department",
		slug: "hospital-medium-average-fee-by-department",
		description:
			"Return each department name with the average consultation fee of its doctors, rounded to two decimals, highest first.",
		explanation:
			"Join doctors to departments and average the consultation_fee within each department.",
		hints:
			"Join departments on doctors.department_id.\nUse ROUND(AVG(consultation_fee), 2).\nGroup by the department name.",
		reference_query:
			"SELECT dep.name AS department, ROUND(AVG(doc.consultation_fee), 2) AS average_fee FROM doctors doc JOIN departments dep ON dep.id = doc.department_id GROUP BY dep.name ORDER BY average_fee DESC",
		evaluation_type: "ORDERED",
		expected_columns: "department,average_fee",
		time_limit_ms: 2000,
	},
	{
		practice_database_id: 2,
		difficulty: "MEDIUM",
		title: "Delivered orders per customer",
		slug: "ecommerce-medium-delivered-orders-per-customer",
		description:
			"Return the first and last name of customers with delivered orders, highest count first, at most ten rows.",
		explanation: "Join orders to users, keep delivered orders, and count per customer.",
		hints:
			"Join users on orders.user_id.\nFilter WHERE status = 'DELIVERED'.\nGroup by the customer's id and name columns.",
		reference_query:
			"SELECT u.first_name, u.last_name, COUNT(*) AS delivered_orders FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'DELIVERED' GROUP BY u.id, u.first_name, u.last_name ORDER BY delivered_orders DESC, u.last_name LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "first_name,last_name,delivered_orders",
		time_limit_ms: 2000,
	},
	{
		practice_database_id: 2,
		difficulty: "MEDIUM",
		title: "Highest rated products",
		slug: "ecommerce-medium-highest-rated-products",
		description:
			"Return each reviewed product with its average rating and review count, best rated first, at most ten rows.",
		explanation: "Join reviews to products and average the rating per product.",
		hints:
			"Join products on reviews.product_id.\nUse ROUND(AVG(rating), 2) and COUNT(*).\nGroup by the product's id and name.",
		reference_query:
			"SELECT p.name, ROUND(AVG(r.rating), 2) AS average_rating, COUNT(*) AS review_count FROM reviews r JOIN products p ON p.id = r.product_id GROUP BY p.id, p.name ORDER BY average_rating DESC, review_count DESC LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "name,average_rating,review_count",
		time_limit_ms: 2000,
	},
	{
		practice_database_id: 1,
		difficulty: "HARD",
		title: "Doctors earning above their department average",
		slug: "hospital-hard-doctors-above-department-average",
		description:
			"Return every doctor whose salary is above the average salary of their department, highest salary first.",
		explanation:
			"Compute each department's average salary in a CTE, then compare every doctor against it.",
		hints:
			"Write a CTE that groups doctors by department_id and averages salary.\nJoin the CTE back on department_id.\nFilter WHERE salary is greater than the average.",
		reference_query:
			"WITH department_averages AS (SELECT department_id, AVG(salary) AS average_salary FROM doctors GROUP BY department_id) SELECT d.first_name, d.last_name, d.salary, ROUND(da.average_salary, 2) AS department_average FROM doctors d JOIN department_averages da ON da.department_id = d.department_id WHERE d.salary > da.average_salary ORDER BY d.salary DESC",
		evaluation_type: "ORDERED",
		expected_columns: "first_name,last_name,salary,department_average",
		time_limit_ms: 3000,
	},
	{
		practice_database_id: 1,
		difficulty: "HARD",
		title: "Patients admitted more than once",
		slug: "hospital-hard-repeat-patients",
		description:
			"Return patients with more than one admission and their admission count, most admissions first, at most ten rows.",
		explanation: "Group admissions by patient and keep the groups that have more than one row.",
		hints:
			"Join patients on admissions.patient_id.\nGroup by the patient's id and name columns.\nUse HAVING COUNT(*) > 1.",
		reference_query:
			"SELECT p.first_name, p.last_name, COUNT(*) AS admission_count FROM admissions a JOIN patients p ON p.id = a.patient_id GROUP BY p.id, p.first_name, p.last_name HAVING COUNT(*) > 1 ORDER BY admission_count DESC, p.last_name LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "first_name,last_name,admission_count",
		time_limit_ms: 3000,
	},
	{
		practice_database_id: 1,
		difficulty: "HARD",
		title: "Abnormal lab results per test",
		slug: "hospital-hard-abnormal-lab-results",
		description:
			"Return each lab test name, its number of abnormal results and its total number of results, most abnormal results first.",
		explanation:
			"Count results per test and use a CASE expression to count only the abnormal ones.",
		hints:
			"Join lab_results to lab_orders, then lab_orders to lab_tests.\nUse SUM(CASE WHEN is_abnormal THEN 1 ELSE 0 END) for abnormal_count.\nCount all rows for total_results and group by the test name.",
		reference_query:
			"SELECT lt.name, SUM(CASE WHEN lr.is_abnormal THEN 1 ELSE 0 END) AS abnormal_count, COUNT(*) AS total_results FROM lab_results lr JOIN lab_orders lo ON lo.id = lr.lab_order_id JOIN lab_tests lt ON lt.id = lo.lab_test_id GROUP BY lt.name ORDER BY abnormal_count DESC, lt.name",
		evaluation_type: "ORDERED",
		expected_columns: "name,abnormal_count,total_results",
		time_limit_ms: 3000,
	},
	{
		practice_database_id: 2,
		difficulty: "HARD",
		title: "Monthly revenue",
		slug: "ecommerce-hard-monthly-revenue",
		description:
			"Return revenue per calendar month from non-cancelled orders, oldest month first.",
		explanation:
			"Truncate the order timestamp to the month, then sum the order totals per month.",
		hints:
			"Exclude orders with status 'CANCELLED'.\nUse DATE_TRUNC('month', placed_at) AS month.\nSum total_amount and group by the truncated month.",
		reference_query:
			"SELECT DATE_TRUNC('month', o.placed_at) AS month, SUM(o.total_amount) AS revenue FROM orders o WHERE o.status <> 'CANCELLED' GROUP BY DATE_TRUNC('month', o.placed_at) ORDER BY month",
		evaluation_type: "ORDERED",
		expected_columns: "month,revenue",
		time_limit_ms: 3000,
	},
	{
		practice_database_id: 2,
		difficulty: "HARD",
		title: "Best selling products",
		slug: "ecommerce-hard-best-selling-products",
		description:
			"Return the ten products with the most units sold in delivered orders.",
		explanation:
			"Reach products through order items and variants, keep delivered orders, and sum the quantities.",
		hints:
			"Join order_items to product_variants, then to products and orders.\nFilter WHERE orders.status = 'DELIVERED'.\nUse SUM(order_items.quantity) AS units_sold and group by the product's id and name.",
		reference_query:
			"SELECT p.name, SUM(oi.quantity) AS units_sold FROM order_items oi JOIN product_variants v ON v.id = oi.variant_id JOIN products p ON p.id = v.product_id JOIN orders o ON o.id = oi.order_id WHERE o.status = 'DELIVERED' GROUP BY p.id, p.name ORDER BY units_sold DESC LIMIT 10",
		evaluation_type: "ORDERED",
		expected_columns: "name,units_sold",
		time_limit_ms: 3000,
	},
];

const MEMORY_LIMIT_KB = 65536;
const MISSING_PRACTICE_DATABASE = /is not configured/;

// The stored expected columns come from running the reference query, exactly as
// POST /api/questions does, so the seeded answer matches what learners submit
// against.
const resolveExpectedColumns = async (question) => {
	const databaseName = toPracticeDatabaseName(question.practice_database_id);
	if (!databaseName)
		return { error: "unsupported practice database" };

	const verification = await runQuery({
		databaseName,
		query: question.reference_query,
		timeoutMs: question.time_limit_ms,
	});

	if (verification.status === "SUCCESS") {
		const columns = verification.result?.columns ?? [];
		if (!columns.length) return { error: "reference query returned no columns" };
		return { columns: columns.map(String).join(",") };
	}

	return {
		error: verification.message ?? verification.status,
		// The project database can still be seeded while the practice databases
		// are not configured; the declared columns are used in that case.
		canFallBack: MISSING_PRACTICE_DATABASE.test(verification.message ?? ""),
	};
};

const toQuestionData = (question, expectedColumns) => ({
	practice_database_id: question.practice_database_id,
	title: question.title,
	slug: question.slug,
	description: question.description,
	difficulty: question.difficulty,
	explanation: question.explanation,
	hints: question.hints,
	rating: 0,
	reference_query: question.reference_query,
	evaluation_type: question.evaluation_type,
	expected_columns: expectedColumns,
	time_limit_ms: question.time_limit_ms,
	memory_limit_ms: MEMORY_LIMIT_KB,
});

const main = async () => {
	const prisma = await getPrismaClient();
	let created = 0;
	let updated = 0;
	const skipped = [];

	console.log(`Seeding ${QUESTIONS.length} practice questions...`);

	for (const question of QUESTIONS) {
		const resolved = await resolveExpectedColumns(question);
		let expectedColumns = resolved.columns;

		if (!expectedColumns && resolved.canFallBack) {
			expectedColumns = question.expected_columns;
			console.warn(
				`  ! ${question.slug}: practice database not configured, using declared columns`,
			);
		}
		if (!expectedColumns) {
			skipped.push({ slug: question.slug, reason: resolved.error });
			console.error(`  x ${question.slug}: ${resolved.error}`);
			continue;
		}

		const data = toQuestionData(question, expectedColumns);
		const existing = await prisma.Questions.findUnique({
			where: { slug: question.slug },
			select: { id: true },
		});
		await prisma.Questions.upsert({
			where: { slug: question.slug },
			create: data,
			update: data,
		});

		if (existing) updated += 1;
		else created += 1;
		console.log(
			`  ${existing ? "~" : "+"} ${question.difficulty.padEnd(6)} ${question.slug}`,
		);
	}

	console.log(
		`Done. ${created} created, ${updated} refreshed, ${skipped.length} skipped.`,
	);
	if (skipped.length) process.exitCode = 1;

	await prisma.$disconnect();
};

main().catch(async (error) => {
	console.error(error);
	process.exit(1);
});
