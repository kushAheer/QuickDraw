import type { SchemaColumn, SchemaTable } from "../types/question";

export type PracticeDatabase = {
	name: string;
	label: string;
	tables: SchemaTable[];
};

// "column:type[:pk|fk]" keeps the catalogues readable.
const table = (name: string, columns: string[]): SchemaTable => ({
	name,
	columns: columns.map((spec) => {
		const [columnName, type, key] = spec.split(":");
		const column: SchemaColumn = { name: columnName, type };
		if (key === "pk" || key === "fk") column.key = key;
		return column;
	}),
});

// Mirrors Backend/practice_databases/hospital/schema.sql.
const hospitalTables = [
	table("departments", ["id:int:pk", "name:text", "floor:int", "head_doctor_id:int:fk"]),
	table("specializations", ["id:int:pk", "name:text", "description:text"]),
	table("doctors", [
		"id:int:pk",
		"department_id:int:fk",
		"supervisor_id:int:fk",
		"first_name:text",
		"last_name:text",
		"email:text",
		"phone:text",
		"license_number:text",
		"hire_date:date",
		"salary:numeric",
		"consultation_fee:numeric",
		"is_active:bool",
	]),
	table("doctor_specializations", [
		"doctor_id:int:fk",
		"specialization_id:int:fk",
		"certified_on:date",
	]),
	table("nurses", [
		"id:int:pk",
		"department_id:int:fk",
		"first_name:text",
		"last_name:text",
		"email:text",
		"shift:enum",
		"hire_date:date",
	]),
	table("wards", ["id:int:pk", "department_id:int:fk", "name:text", "type:enum"]),
	table("beds", [
		"id:int:pk",
		"ward_id:int:fk",
		"bed_number:text",
		"daily_rate:numeric",
		"status:enum",
	]),
	table("patients", [
		"id:int:pk",
		"first_name:text",
		"last_name:text",
		"gender:enum",
		"date_of_birth:date",
		"blood_group:text",
		"phone:text",
		"email:text",
		"city:text",
		"emergency_contact_name:text",
		"emergency_contact_phone:text",
		"registered_at:timestamp",
	]),
	table("insurance_providers", ["id:int:pk", "name:text", "contact_email:text"]),
	table("patient_insurances", [
		"id:int:pk",
		"patient_id:int:fk",
		"provider_id:int:fk",
		"policy_number:text",
		"coverage_percent:int",
		"valid_from:date",
		"valid_to:date",
	]),
	table("appointments", [
		"id:int:pk",
		"patient_id:int:fk",
		"doctor_id:int:fk",
		"scheduled_at:timestamp",
		"status:enum",
		"type:enum",
		"reason:text",
	]),
	table("diagnoses", ["id:int:pk", "icd_code:text", "name:text", "category:text"]),
	table("appointment_diagnoses", [
		"id:int:pk",
		"appointment_id:int:fk",
		"diagnosis_id:int:fk",
		"severity:enum",
		"notes:text",
	]),
	table("admissions", [
		"id:int:pk",
		"patient_id:int:fk",
		"bed_id:int:fk",
		"doctor_id:int:fk",
		"admitted_at:timestamp",
		"discharged_at:timestamp",
		"status:enum",
		"reason:text",
	]),
	table("admission_nurses", ["admission_id:int:fk", "nurse_id:int:fk"]),
	table("manufacturers", ["id:int:pk", "name:text", "country:text"]),
	table("medicines", [
		"id:int:pk",
		"manufacturer_id:int:fk",
		"name:text",
		"form:enum",
		"price:numeric",
	]),
	table("prescriptions", [
		"id:int:pk",
		"appointment_id:int:fk",
		"patient_id:int:fk",
		"doctor_id:int:fk",
		"issued_at:timestamp",
		"notes:text",
	]),
	table("prescription_items", [
		"id:int:pk",
		"prescription_id:int:fk",
		"medicine_id:int:fk",
		"dosage:text",
		"duration_days:int",
		"quantity:int",
	]),
	table("lab_tests", [
		"id:int:pk",
		"name:text",
		"category:text",
		"price:numeric",
		"unit:text",
		"ref_min:numeric",
		"ref_max:numeric",
	]),
	table("lab_orders", [
		"id:int:pk",
		"lab_test_id:int:fk",
		"doctor_id:int:fk",
		"appointment_id:int:fk",
		"admission_id:int:fk",
		"status:enum",
		"ordered_at:timestamp",
	]),
	table("lab_results", [
		"id:int:pk",
		"lab_order_id:int:fk",
		"result_value:numeric",
		"is_abnormal:bool",
		"resulted_at:timestamp",
	]),
	table("bills", [
		"id:int:pk",
		"patient_id:int:fk",
		"appointment_id:int:fk",
		"admission_id:int:fk",
		"patient_insurance_id:int:fk",
		"total_amount:numeric",
		"insurance_covered:numeric",
		"status:enum",
		"issued_at:timestamp",
	]),
	table("bill_items", [
		"id:int:pk",
		"bill_id:int:fk",
		"item_type:enum",
		"description:text",
		"quantity:int",
		"unit_price:numeric",
		"amount:numeric",
	]),
	table("payments", [
		"id:int:pk",
		"bill_id:int:fk",
		"amount:numeric",
		"method:enum",
		"paid_at:timestamp",
	]),
];

// Mirrors Backend/practice_databases/ecommerce/schema.sql.
const ecommerceTables = [
	table("users", [
		"id:int:pk",
		"email:text",
		"first_name:text",
		"last_name:text",
		"phone:text",
		"role:enum",
		"is_active:bool",
		"referred_by_id:int:fk",
		"created_at:timestamp",
	]),
	table("addresses", [
		"id:int:pk",
		"user_id:int:fk",
		"type:enum",
		"line1:text",
		"city:text",
		"state:text",
		"postal_code:text",
		"country:text",
		"is_default:bool",
	]),
	table("categories", [
		"id:int:pk",
		"parent_id:int:fk",
		"name:text",
		"slug:text",
	]),
	table("brands", ["id:int:pk", "name:text", "country:text"]),
	table("sellers", [
		"id:int:pk",
		"name:text",
		"email:text",
		"city:text",
		"rating:numeric",
		"joined_at:timestamp",
	]),
	table("products", [
		"id:int:pk",
		"seller_id:int:fk",
		"brand_id:int:fk",
		"category_id:int:fk",
		"name:text",
		"description:text",
		"base_price:numeric",
		"is_active:bool",
		"created_at:timestamp",
	]),
	table("product_variants", [
		"id:int:pk",
		"product_id:int:fk",
		"sku:text",
		"color:text",
		"size:text",
		"price:numeric",
		"weight_grams:int",
	]),
];

export const PRACTICE_DATABASES: Record<number, PracticeDatabase> = {
	1: { name: "hospital", label: "Hospital", tables: hospitalTables },
	2: { name: "ecommerce", label: "Ecommerce", tables: ecommerceTables },
	3: { name: "company", label: "Company", tables: [] },
	4: { name: "university", label: "University", tables: [] },
};
