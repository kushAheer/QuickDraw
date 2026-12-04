import "dotenv/config";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	connectPracticeDatabase,
	createRandom,
	createSeedingHelpers,
	insertObjects,
	resetAndApplySchema,
	syncSequences,
} from "../seed_utils.js";

const directory = path.dirname(fileURLToPath(import.meta.url));
const NOW = new Date();
const random = createRandom(42);
const { int, pick, chance, sample, weighted, money, addDays, capNow } =
	createSeedingHelpers(random);

const FIRST_NAMES = [
	"Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Ayaan",
	"Krishna", "Ishaan", "Ananya", "Diya", "Aadhya", "Saanvi", "Pari", "Anika",
	"Navya", "Mira", "Riya", "Neha", "Rahul", "Karan", "Priya", "Sneha", "Vikram",
	"Meera", "Rohan", "Tanvi", "Kabir", "Ira",
];
const LAST_NAMES = [
	"Sharma", "Verma", "Gupta", "Reddy", "Iyer", "Nair", "Patel", "Desai",
	"Khan", "Singh", "Kaur", "Mehta", "Joshi", "Rao", "Das", "Banerjee",
	"Chopra", "Kapoor", "Malhotra", "Shah",
];
const DEPARTMENTS = [
	"Cardiology", "Neurology", "Orthopedics", "Pediatrics", "Oncology",
	"Dermatology", "Gynecology", "Emergency", "Radiology", "General Medicine",
];
const SPECIALIZATIONS = [
	"Interventional Cardiology", "Electrophysiology", "Neurosurgery",
	"Stroke Medicine", "Joint Replacement", "Sports Medicine", "Neonatology",
	"Pediatric Surgery", "Medical Oncology", "Radiation Oncology",
	"Cosmetic Dermatology", "Obstetrics", "Critical Care", "Diagnostic Radiology",
	"Internal Medicine",
];
const CITIES = [
	"Delhi", "Noida", "Gurugram", "Ghaziabad", "Faridabad", "Mumbai", "Pune",
	"Bengaluru", "Hyderabad", "Chennai", "Kolkata", "Jaipur", "Lucknow", "Chandigarh",
];
const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const INSURERS = [
	"Star Health", "HDFC Ergo", "ICICI Lombard", "Niva Bupa", "Care Health",
	"Bajaj Allianz", "New India Assurance", "Tata AIG",
];
const REASONS = [
	"Chest pain", "Persistent cough", "Fever for 3 days", "Back pain", "Skin rash",
	"Routine checkup", "Follow-up after surgery", "Headache", "Joint pain",
	"Abdominal pain", "High blood pressure review", "Diabetes review",
];
const DIAGNOSES = [
	["I10", "Essential hypertension", "Cardiovascular"],
	["E11", "Type 2 diabetes mellitus", "Endocrine"],
	["J45", "Asthma", "Respiratory"],
	["M54", "Dorsalgia (back pain)", "Musculoskeletal"],
	["K29", "Gastritis", "Digestive"],
	["J06", "Acute upper respiratory infection", "Respiratory"],
	["N39", "Urinary tract infection", "Genitourinary"],
	["G43", "Migraine", "Neurological"],
	["L20", "Atopic dermatitis", "Dermatological"],
	["F41", "Anxiety disorder", "Mental health"],
	["I25", "Chronic ischemic heart disease", "Cardiovascular"],
	["M17", "Knee osteoarthritis", "Musculoskeletal"],
	["E78", "Hyperlipidemia", "Endocrine"],
	["D50", "Iron deficiency anemia", "Hematological"],
	["B34", "Viral infection", "Infectious"],
	["R51", "Headache", "Neurological"],
	["J18", "Pneumonia", "Respiratory"],
	["K21", "GERD", "Digestive"],
	["C50", "Breast cancer", "Oncological"],
	["O80", "Normal delivery", "Obstetric"],
	["S52", "Forearm fracture", "Injury"],
	["A09", "Gastroenteritis", "Infectious"],
	["E03", "Hypothyroidism", "Endocrine"],
	["L70", "Acne", "Dermatological"],
	["H10", "Conjunctivitis", "Eye"],
];
const GENERICS = [
	"Paracetamol", "Amoxicillin", "Metformin", "Atorvastatin", "Amlodipine",
	"Omeprazole", "Cetirizine", "Azithromycin", "Ibuprofen", "Pantoprazole",
	"Losartan", "Salbutamol", "Levothyroxine", "Aspirin", "Clopidogrel",
	"Diclofenac", "Ciprofloxacin", "Montelukast", "Insulin Glargine", "Prednisolone",
];
const STRENGTHS = ["250mg", "500mg", "1000mg"];
const LAB_TESTS = [
	["Hemoglobin", "Hematology", 250, "g/dL", 12, 17],
	["WBC Count", "Hematology", 300, "10^3/uL", 4, 11],
	["Platelet Count", "Hematology", 300, "10^3/uL", 150, 450],
	["Fasting Glucose", "Biochemistry", 150, "mg/dL", 70, 100],
	["HbA1c", "Biochemistry", 600, "%", 4, 5.7],
	["Total Cholesterol", "Lipid", 450, "mg/dL", 125, 200],
	["LDL Cholesterol", "Lipid", 450, "mg/dL", 0, 100],
	["HDL Cholesterol", "Lipid", 450, "mg/dL", 40, 60],
	["Triglycerides", "Lipid", 400, "mg/dL", 0, 150],
	["Creatinine", "Renal", 300, "mg/dL", 0.6, 1.3],
	["Urea", "Renal", 250, "mg/dL", 7, 20],
	["SGPT (ALT)", "Liver", 350, "U/L", 7, 56],
	["SGOT (AST)", "Liver", 350, "U/L", 10, 40],
	["Bilirubin Total", "Liver", 300, "mg/dL", 0.1, 1.2],
	["TSH", "Thyroid", 500, "mIU/L", 0.4, 4],
	["Vitamin D", "Vitamins", 1200, "ng/mL", 30, 100],
	["Vitamin B12", "Vitamins", 900, "pg/mL", 200, 900],
	["CRP", "Inflammation", 500, "mg/L", 0, 10],
	["Sodium", "Electrolytes", 200, "mmol/L", 135, 145],
	["Potassium", "Electrolytes", 200, "mmol/L", 3.5, 5.1],
];
const BED_RATES = {
	GENERAL: 1500,
	ICU: 9000,
	PRIVATE: 5000,
	MATERNITY: 3500,
	PEDIATRIC: 2500,
};

const TABLES_WITH_ID = [
	"departments", "specializations", "doctors", "nurses", "wards", "beds",
	"patients", "insurance_providers", "patient_insurances", "appointments",
	"diagnoses", "appointment_diagnoses", "admissions", "manufacturers",
	"medicines", "prescriptions", "prescription_items", "lab_tests",
	"lab_orders", "lab_results", "bills", "bill_items", "payments",
];

const personName = () => [pick(FIRST_NAMES), pick(LAST_NAMES)];
const phoneNumber = () => `9${int(100000000, 999999999)}`;

async function main() {
	const { client, database } = await connectPracticeDatabase(
		"HOSPITAL_DATABASE_URL",
	);
	console.log(`Rebuilding the "${database}" practice database...`);
	await resetAndApplySchema(client, path.join(directory, "schema.sql"));

	const departments = DEPARTMENTS.map((name, index) => ({
		id: index + 1,
		name,
		floor: (index % 5) + 1,
		head_doctor_id: null,
	}));
	await insertObjects(client, "departments", departments);

	const specializations = SPECIALIZATIONS.map((name, index) => ({
		id: index + 1,
		name,
		description: `${name} services and procedures`,
	}));
	await insertObjects(client, "specializations", specializations);

	const doctors = Array.from({ length: 50 }, (_, index) => {
		const id = index + 1;
		const [first_name, last_name] = personName();
		return {
			id,
			department_id: id <= 10 ? id : pick(departments).id,
			supervisor_id: id <= 10 ? null : int(1, 10),
			first_name,
			last_name,
			email: `doctor${id}@citycare.test`,
			phone: phoneNumber(),
			license_number: `MCI-${100000 + id}`,
			hire_date: addDays(NOW, -int(30, 7000)),
			salary: money(80000, 400000),
			consultation_fee: money(300, 2500),
			is_active: chance(0.95),
		};
	});
	await insertObjects(client, "doctors", doctors);

	// The first ten doctors are the senior consultant of their department.
	await client.query(
		"UPDATE departments SET head_doctor_id = id WHERE id BETWEEN 1 AND 10",
	);
	console.log("  department heads assigned");

	const doctorSpecializations = [];
	for (const doctor of doctors)
		for (const specialization of sample(specializations, int(1, 3)))
			doctorSpecializations.push({
				doctor_id: doctor.id,
				specialization_id: specialization.id,
				certified_on: addDays(NOW, -int(365, 5400)),
			});
	await insertObjects(client, "doctor_specializations", doctorSpecializations);

	const nurses = Array.from({ length: 80 }, (_, index) => {
		const id = index + 1;
		const [first_name, last_name] = personName();
		return {
			id,
			department_id: pick(departments).id,
			first_name,
			last_name,
			email: `nurse${id}@citycare.test`,
			shift: pick(["MORNING", "EVENING", "NIGHT"]),
			hire_date: addDays(NOW, -int(30, 4000)),
		};
	});
	await insertObjects(client, "nurses", nurses);

	const wards = [];
	for (const department of departments) {
		const wardCount = int(2, 3);
		for (let index = 1; index <= wardCount; index += 1) {
			const type =
				department.name === "Pediatrics"
					? "PEDIATRIC"
					: department.name === "Gynecology"
						? "MATERNITY"
						: pick(["GENERAL", "GENERAL", "ICU", "PRIVATE"]);
			wards.push({
				id: wards.length + 1,
				department_id: department.id,
				name: `${department.name} Ward ${index}`,
				type,
			});
		}
	}
	await insertObjects(client, "wards", wards);

	const beds = [];
	for (const ward of wards) {
		const bedCount = int(8, 12);
		for (let index = 1; index <= bedCount; index += 1) {
			const rate = BED_RATES[ward.type];
			beds.push({
				id: beds.length + 1,
				ward_id: ward.id,
				bed_number: `W${ward.id}-B${index}`,
				daily_rate: money(rate * 0.9, rate * 1.2),
				status: weighted([
					["AVAILABLE", 60],
					["OCCUPIED", 35],
					["MAINTENANCE", 5],
				]),
			});
		}
	}
	await insertObjects(client, "beds", beds);
	const bedById = new Map(beds.map((bed) => [bed.id, bed]));

	const patients = Array.from({ length: 300 }, (_, index) => {
		const id = index + 1;
		const [first_name, last_name] = personName();
		return {
			id,
			first_name,
			last_name,
			gender: weighted([
				["MALE", 48],
				["FEMALE", 48],
				["OTHER", 4],
			]),
			date_of_birth: addDays(NOW, -int(365, 90 * 365)),
			blood_group: pick(BLOOD_GROUPS),
			phone: phoneNumber(),
			email: chance(0.7) ? `patient${id}@mail.test` : null,
			city: pick(CITIES),
			emergency_contact_name: personName().join(" "),
			emergency_contact_phone: phoneNumber(),
			registered_at: addDays(NOW, -int(1, 1460)),
		};
	});
	await insertObjects(client, "patients", patients);

	const insuranceProviders = INSURERS.map((name, index) => ({
		id: index + 1,
		name,
		contact_email: `claims@${name.toLowerCase().replace(/[^a-z]/g, "")}.test`,
	}));
	await insertObjects(client, "insurance_providers", insuranceProviders);

	const patientInsurances = [];
	for (const patient of patients) {
		if (!chance(0.6)) continue;
		const valid_from = addDays(NOW, -int(60, 1095));
		patientInsurances.push({
			id: patientInsurances.length + 1,
			patient_id: patient.id,
			provider_id: pick(insuranceProviders).id,
			policy_number: `POL-${String(patientInsurances.length + 1).padStart(6, "0")}`,
			coverage_percent: pick([50, 60, 70, 80, 90]),
			valid_from,
			valid_to: addDays(valid_from, pick([365, 730, 1095])),
		});
	}
	await insertObjects(client, "patient_insurances", patientInsurances);
	const insuranceByPatient = new Map();
	for (const policy of patientInsurances) {
		const list = insuranceByPatient.get(policy.patient_id) ?? [];
		list.push(policy);
		insuranceByPatient.set(policy.patient_id, list);
	}

	const appointments = Array.from({ length: 1500 }, (_, index) => {
		const scheduled_at = addDays(NOW, int(-730, 60));
		return {
			id: index + 1,
			patient_id: pick(patients).id,
			doctor_id: pick(doctors).id,
			scheduled_at,
			status:
				scheduled_at < NOW
					? weighted([
							["COMPLETED", 80],
							["CANCELLED", 12],
							["NO_SHOW", 8],
						])
					: "SCHEDULED",
			type: weighted([
				["CONSULTATION", 50],
				["FOLLOW_UP", 25],
				["CHECKUP", 18],
				["EMERGENCY", 7],
			]),
			reason: pick(REASONS),
		};
	});
	await insertObjects(client, "appointments", appointments);
	const completedAppointments = appointments.filter(
		(appointment) => appointment.status === "COMPLETED",
	);

	const diagnoses = DIAGNOSES.map(([icd_code, name, category], index) => ({
		id: index + 1,
		icd_code,
		name,
		category,
	}));
	await insertObjects(client, "diagnoses", diagnoses);

	const appointmentDiagnoses = [];
	for (const appointment of completedAppointments) {
		if (!chance(0.7)) continue;
		for (const diagnosis of sample(diagnoses, int(1, 2)))
			appointmentDiagnoses.push({
				id: appointmentDiagnoses.length + 1,
				appointment_id: appointment.id,
				diagnosis_id: diagnosis.id,
				severity: weighted([
					["MILD", 50],
					["MODERATE", 35],
					["SEVERE", 15],
				]),
				notes: chance(0.4) ? "Follow-up advised after two weeks." : null,
			});
	}
	await insertObjects(client, "appointment_diagnoses", appointmentDiagnoses);

	const admissions = Array.from({ length: 200 }, (_, index) => {
		const admitted_at = addDays(NOW, int(-700, -1));
		const stillAdmitted = admitted_at > addDays(NOW, -10) && chance(0.5);
		return {
			id: index + 1,
			patient_id: pick(patients).id,
			bed_id: pick(beds).id,
			doctor_id: pick(doctors).id,
			admitted_at,
			discharged_at: stillAdmitted
				? null
				: capNow(addDays(admitted_at, int(1, 14)), NOW),
			status: stillAdmitted
				? "ADMITTED"
				: weighted([
						["DISCHARGED", 92],
						["TRANSFERRED", 8],
					]),
			reason: pick(REASONS),
		};
	});
	await insertObjects(client, "admissions", admissions);

	const admissionNurses = [];
	for (const admission of admissions)
		for (const nurse of sample(nurses, int(2, 3)))
			admissionNurses.push({
				admission_id: admission.id,
				nurse_id: nurse.id,
			});
	await insertObjects(client, "admission_nurses", admissionNurses);

	const manufacturers = Array.from({ length: 10 }, (_, index) => ({
		id: index + 1,
		name: `${pick(["Sun", "Cipla", "Dr Reddy", "Zydus", "Torrent", "Lupin"])} Pharma ${index + 1}`,
		country: pick(["India", "USA", "Germany", "Switzerland", "UK"]),
	}));
	await insertObjects(client, "manufacturers", manufacturers);

	const medicines = [];
	for (const generic of GENERICS)
		for (const strength of STRENGTHS)
			medicines.push({
				id: medicines.length + 1,
				manufacturer_id: pick(manufacturers).id,
				name: `${generic} ${strength}`,
				form: generic.startsWith("Insulin")
					? "INJECTION"
					: pick(["TABLET", "CAPSULE", "SYRUP", "TABLET"]),
				price: money(5, 500),
			});
	await insertObjects(client, "medicines", medicines);
	const medicineById = new Map(
		medicines.map((medicine) => [medicine.id, medicine]),
	);

	const prescriptions = [];
	const prescriptionItems = [];
	for (const appointment of completedAppointments) {
		if (!chance(0.6)) continue;
		const prescriptionId = prescriptions.length + 1;
		prescriptions.push({
			id: prescriptionId,
			appointment_id: appointment.id,
			patient_id: appointment.patient_id,
			doctor_id: appointment.doctor_id,
			issued_at: appointment.scheduled_at,
			notes: chance(0.3) ? "Take medicines after meals." : null,
		});
		for (const medicine of sample(medicines, int(1, 4)))
			prescriptionItems.push({
				id: prescriptionItems.length + 1,
				prescription_id: prescriptionId,
				medicine_id: medicine.id,
				dosage: pick(["1-0-1", "1-1-1", "0-0-1", "1-0-0"]),
				duration_days: pick([3, 5, 7, 10, 14, 30]),
				quantity: int(6, 60),
			});
	}
	await insertObjects(client, "prescriptions", prescriptions);
	await insertObjects(client, "prescription_items", prescriptionItems);

	const labTests = LAB_TESTS.map(
		([name, category, price, unit, ref_min, ref_max], index) => ({
			id: index + 1,
			name,
			category,
			price,
			unit,
			ref_min,
			ref_max,
		}),
	);
	await insertObjects(client, "lab_tests", labTests);
	const labTestById = new Map(labTests.map((test) => [test.id, test]));

	const labOrders = [];
	const labResults = [];
	const addLabOrder = ({
		labTest,
		doctorId,
		appointmentId = null,
		admissionId = null,
		orderedAt,
	}) => {
		const id = labOrders.length + 1;
		const status = weighted([
			["COMPLETED", 90],
			["ORDERED", 5],
			["CANCELLED", 5],
		]);
		labOrders.push({
			id,
			lab_test_id: labTest.id,
			doctor_id: doctorId,
			appointment_id: appointmentId,
			admission_id: admissionId,
			status,
			ordered_at: orderedAt,
		});
		if (status !== "COMPLETED") return;

		const { ref_min, ref_max } = labTest;
		const value = chance(0.25)
			? Math.round(
					(chance(0.5) ? ref_min * 0.6 : ref_max * 1.5) * 100,
				) / 100
			: money(ref_min, ref_max);
		labResults.push({
			id: labResults.length + 1,
			lab_order_id: id,
			result_value: value,
			is_abnormal: value < ref_min || value > ref_max,
			resulted_at: capNow(addDays(orderedAt, 1), NOW),
		});
	};

	for (const appointment of completedAppointments)
		if (chance(0.35))
			for (const labTest of sample(labTests, int(1, 2)))
				addLabOrder({
					labTest,
					doctorId: appointment.doctor_id,
					appointmentId: appointment.id,
					orderedAt: appointment.scheduled_at,
				});
	for (const admission of admissions)
		for (const labTest of sample(labTests, int(1, 3)))
			addLabOrder({
				labTest,
				doctorId: admission.doctor_id,
				admissionId: admission.id,
				orderedAt: admission.admitted_at,
			});
	await insertObjects(client, "lab_orders", labOrders);
	await insertObjects(client, "lab_results", labResults);

	const doctorFeeById = new Map(
		doctors.map((doctor) => [doctor.id, doctor.consultation_fee]),
	);
	const prescriptionByAppointment = new Map(
		prescriptions.map((prescription) => [
			prescription.appointment_id,
			prescription,
		]),
	);
	const itemsByPrescription = new Map();
	for (const item of prescriptionItems) {
		const list = itemsByPrescription.get(item.prescription_id) ?? [];
		list.push(item);
		itemsByPrescription.set(item.prescription_id, list);
	}
	const groupLabOrders = (key) => {
		const grouped = new Map();
		for (const order of labOrders) {
			if (order[key] == null) continue;
			const list = grouped.get(order[key]) ?? [];
			list.push(order);
			grouped.set(order[key], list);
		}
		return grouped;
	};
	const labOrdersByAppointment = groupLabOrders("appointment_id");
	const labOrdersByAdmission = groupLabOrders("admission_id");

	const bills = [];
	const billItems = [];
	const payments = [];
	const addPayment = (billId, amount, method, paidAt) => {
		if (amount <= 0) return;
		payments.push({
			id: payments.length + 1,
			bill_id: billId,
			amount: Math.round(amount * 100) / 100,
			method,
			paid_at: capNow(paidAt, NOW),
		});
	};
	const labItems = (orders = []) =>
		orders
			.filter((order) => order.status === "COMPLETED")
			.map((order) => {
				const labTest = labTestById.get(order.lab_test_id);
				return {
					item_type: "LAB_TEST",
					description: labTest.name,
					quantity: 1,
					unit_price: labTest.price,
					amount: labTest.price,
				};
			});
	const addBill = ({
		patientId,
		appointmentId = null,
		admissionId = null,
		issuedAt,
		items,
	}) => {
		const id = bills.length + 1;
		const total = Math.round(items.reduce((sum, item) => sum + item.amount, 0) * 100) / 100;
		const policy = (insuranceByPatient.get(patientId) ?? []).find(
			(candidate) =>
				candidate.valid_from <= issuedAt && candidate.valid_to >= issuedAt,
		);
		const covered = policy
			? Math.round(((total * policy.coverage_percent) / 100) * 100) / 100
			: 0;
		const payable = Math.round((total - covered) * 100) / 100;
		const status = weighted([
			["PAID", 70],
			["PARTIAL", 15],
			["PENDING", 15],
		]);
		bills.push({
			id,
			patient_id: patientId,
			appointment_id: appointmentId,
			admission_id: admissionId,
			patient_insurance_id: policy ? policy.id : null,
			total_amount: total,
			insurance_covered: covered,
			status,
			issued_at: issuedAt,
		});
		for (const item of items)
			billItems.push({ id: billItems.length + 1, bill_id: id, ...item });

		if (status === "PENDING") return;
		if (covered > 0)
			addPayment(id, covered, "INSURANCE", addDays(issuedAt, int(3, 20)));
		const patientPays =
			status === "PAID" ? payable : Math.round(payable * 0.5 * 100) / 100;
		addPayment(id, patientPays, pick(["CASH", "CARD", "UPI"]), addDays(issuedAt, int(0, 10)));
	};

	for (const appointment of completedAppointments) {
		const consultationFee = doctorFeeById.get(appointment.doctor_id);
		const items = [
			{
				item_type: "CONSULTATION",
				description: "Doctor consultation",
				quantity: 1,
				unit_price: consultationFee,
				amount: consultationFee,
			},
		];
		const prescription = prescriptionByAppointment.get(appointment.id);
		for (const item of itemsByPrescription.get(prescription?.id) ?? []) {
			const medicine = medicineById.get(item.medicine_id);
			items.push({
				item_type: "MEDICINE",
				description: medicine.name,
				quantity: item.quantity,
				unit_price: medicine.price,
				amount: Math.round(medicine.price * item.quantity * 100) / 100,
			});
		}
		items.push(...labItems(labOrdersByAppointment.get(appointment.id)));
		addBill({
			patientId: appointment.patient_id,
			appointmentId: appointment.id,
			issuedAt: appointment.scheduled_at,
			items,
		});
	}

	for (const admission of admissions.filter((row) => row.discharged_at)) {
		const days = Math.max(
			1,
			Math.ceil((admission.discharged_at - admission.admitted_at) / 86_400_000),
		);
		const rate = bedById.get(admission.bed_id).daily_rate;
		const items = [
			{
				item_type: "ROOM_CHARGE",
				description: `Room charges (${days} days)`,
				quantity: days,
				unit_price: rate,
				amount: Math.round(rate * days * 100) / 100,
			},
		];
		if (chance(0.5)) {
			const procedurePrice = money(5000, 150000);
			items.push({
				item_type: "PROCEDURE",
				description: "Surgical / medical procedure",
				quantity: 1,
				unit_price: procedurePrice,
				amount: procedurePrice,
			});
		}
		items.push(...labItems(labOrdersByAdmission.get(admission.id)));
		addBill({
			patientId: admission.patient_id,
			admissionId: admission.id,
			issuedAt: admission.discharged_at,
			items,
		});
	}

	await insertObjects(client, "bills", bills);
	await insertObjects(client, "bill_items", billItems);
	await insertObjects(client, "payments", payments);
	await syncSequences(client, TABLES_WITH_ID);

	console.log(`Done. The "${database}" practice database is ready.`);
	await client.end();
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
