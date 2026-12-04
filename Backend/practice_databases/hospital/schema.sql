CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE', 'OTHER');
CREATE TYPE "Shift" AS ENUM ('MORNING', 'EVENING', 'NIGHT');
CREATE TYPE "WardType" AS ENUM ('GENERAL', 'ICU', 'PRIVATE', 'MATERNITY', 'PEDIATRIC');
CREATE TYPE "BedStatus" AS ENUM ('AVAILABLE', 'OCCUPIED', 'MAINTENANCE');
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED', 'NO_SHOW');
CREATE TYPE "AppointmentType" AS ENUM ('CONSULTATION', 'FOLLOW_UP', 'EMERGENCY', 'CHECKUP');
CREATE TYPE "Severity" AS ENUM ('MILD', 'MODERATE', 'SEVERE');
CREATE TYPE "AdmissionStatus" AS ENUM ('ADMITTED', 'DISCHARGED', 'TRANSFERRED');
CREATE TYPE "MedicineForm" AS ENUM ('TABLET', 'CAPSULE', 'SYRUP', 'INJECTION');
CREATE TYPE "LabOrderStatus" AS ENUM ('ORDERED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "BillStatus" AS ENUM ('PENDING', 'PARTIAL', 'PAID');
CREATE TYPE "BillItemType" AS ENUM ('CONSULTATION', 'MEDICINE', 'LAB_TEST', 'ROOM_CHARGE', 'PROCEDURE');
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'CARD', 'UPI', 'INSURANCE');

CREATE TABLE departments (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    floor INTEGER NOT NULL,
    head_doctor_id INTEGER UNIQUE
);

CREATE TABLE specializations (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL
);

CREATE TABLE doctors (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL,
    supervisor_id INTEGER,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    license_number TEXT NOT NULL UNIQUE,
    hire_date DATE NOT NULL,
    salary DECIMAL(10, 2) NOT NULL,
    consultation_fee DECIMAL(8, 2) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT doctors_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id),
    CONSTRAINT doctors_supervisor_id_fkey FOREIGN KEY (supervisor_id) REFERENCES doctors(id)
);
CREATE INDEX doctors_department_id_idx ON doctors(department_id);
CREATE INDEX doctors_supervisor_id_idx ON doctors(supervisor_id);

ALTER TABLE departments
    ADD CONSTRAINT departments_head_doctor_id_fkey FOREIGN KEY (head_doctor_id) REFERENCES doctors(id);

CREATE TABLE doctor_specializations (
    doctor_id INTEGER NOT NULL,
    specialization_id INTEGER NOT NULL,
    certified_on DATE NOT NULL,
    PRIMARY KEY (doctor_id, specialization_id),
    CONSTRAINT doctor_specializations_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT doctor_specializations_specialization_id_fkey FOREIGN KEY (specialization_id) REFERENCES specializations(id)
);

CREATE TABLE nurses (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    shift "Shift" NOT NULL,
    hire_date DATE NOT NULL,
    CONSTRAINT nurses_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id)
);
CREATE INDEX nurses_department_id_idx ON nurses(department_id);

CREATE TABLE wards (
    id SERIAL PRIMARY KEY,
    department_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    type "WardType" NOT NULL,
    CONSTRAINT wards_department_id_fkey FOREIGN KEY (department_id) REFERENCES departments(id)
);
CREATE INDEX wards_department_id_idx ON wards(department_id);

CREATE TABLE beds (
    id SERIAL PRIMARY KEY,
    ward_id INTEGER NOT NULL,
    bed_number TEXT NOT NULL,
    daily_rate DECIMAL(8, 2) NOT NULL,
    status "BedStatus" NOT NULL DEFAULT 'AVAILABLE',
    UNIQUE (ward_id, bed_number),
    CONSTRAINT beds_ward_id_fkey FOREIGN KEY (ward_id) REFERENCES wards(id)
);

CREATE TABLE patients (
    id SERIAL PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    gender "Gender" NOT NULL,
    date_of_birth DATE NOT NULL,
    blood_group TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    city TEXT NOT NULL,
    emergency_contact_name TEXT NOT NULL,
    emergency_contact_phone TEXT NOT NULL,
    registered_at TIMESTAMP(3) NOT NULL
);
CREATE INDEX patients_city_idx ON patients(city);

CREATE TABLE insurance_providers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    contact_email TEXT NOT NULL
);

CREATE TABLE patient_insurances (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL,
    provider_id INTEGER NOT NULL,
    policy_number TEXT NOT NULL UNIQUE,
    coverage_percent INTEGER NOT NULL,
    valid_from DATE NOT NULL,
    valid_to DATE NOT NULL,
    CONSTRAINT patient_insurances_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT patient_insurances_provider_id_fkey FOREIGN KEY (provider_id) REFERENCES insurance_providers(id)
);
CREATE INDEX patient_insurances_patient_id_idx ON patient_insurances(patient_id);
CREATE INDEX patient_insurances_provider_id_idx ON patient_insurances(provider_id);

CREATE TABLE appointments (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL,
    scheduled_at TIMESTAMP(3) NOT NULL,
    status "AppointmentStatus" NOT NULL,
    type "AppointmentType" NOT NULL,
    reason TEXT NOT NULL,
    CONSTRAINT appointments_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT appointments_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);
CREATE INDEX appointments_patient_id_idx ON appointments(patient_id);
CREATE INDEX appointments_doctor_id_idx ON appointments(doctor_id);
CREATE INDEX appointments_scheduled_at_idx ON appointments(scheduled_at);

CREATE TABLE diagnoses (
    id SERIAL PRIMARY KEY,
    icd_code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    category TEXT NOT NULL
);

CREATE TABLE appointment_diagnoses (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER NOT NULL,
    diagnosis_id INTEGER NOT NULL,
    severity "Severity" NOT NULL,
    notes TEXT,
    UNIQUE (appointment_id, diagnosis_id),
    CONSTRAINT appointment_diagnoses_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    CONSTRAINT appointment_diagnoses_diagnosis_id_fkey FOREIGN KEY (diagnosis_id) REFERENCES diagnoses(id)
);

CREATE TABLE admissions (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL,
    bed_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL,
    admitted_at TIMESTAMP(3) NOT NULL,
    discharged_at TIMESTAMP(3),
    status "AdmissionStatus" NOT NULL,
    reason TEXT NOT NULL,
    CONSTRAINT admissions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT admissions_bed_id_fkey FOREIGN KEY (bed_id) REFERENCES beds(id),
    CONSTRAINT admissions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);
CREATE INDEX admissions_patient_id_idx ON admissions(patient_id);
CREATE INDEX admissions_bed_id_idx ON admissions(bed_id);
CREATE INDEX admissions_doctor_id_idx ON admissions(doctor_id);

CREATE TABLE admission_nurses (
    admission_id INTEGER NOT NULL,
    nurse_id INTEGER NOT NULL,
    PRIMARY KEY (admission_id, nurse_id),
    CONSTRAINT admission_nurses_admission_id_fkey FOREIGN KEY (admission_id) REFERENCES admissions(id),
    CONSTRAINT admission_nurses_nurse_id_fkey FOREIGN KEY (nurse_id) REFERENCES nurses(id)
);

CREATE TABLE manufacturers (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    country TEXT NOT NULL
);

CREATE TABLE medicines (
    id SERIAL PRIMARY KEY,
    manufacturer_id INTEGER NOT NULL,
    name TEXT NOT NULL UNIQUE,
    form "MedicineForm" NOT NULL,
    price DECIMAL(8, 2) NOT NULL,
    CONSTRAINT medicines_manufacturer_id_fkey FOREIGN KEY (manufacturer_id) REFERENCES manufacturers(id)
);
CREATE INDEX medicines_manufacturer_id_idx ON medicines(manufacturer_id);

CREATE TABLE prescriptions (
    id SERIAL PRIMARY KEY,
    appointment_id INTEGER NOT NULL,
    patient_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL,
    issued_at TIMESTAMP(3) NOT NULL,
    notes TEXT,
    CONSTRAINT prescriptions_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    CONSTRAINT prescriptions_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT prescriptions_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES doctors(id)
);
CREATE INDEX prescriptions_appointment_id_idx ON prescriptions(appointment_id);
CREATE INDEX prescriptions_patient_id_idx ON prescriptions(patient_id);
CREATE INDEX prescriptions_doctor_id_idx ON prescriptions(doctor_id);

CREATE TABLE prescription_items (
    id SERIAL PRIMARY KEY,
    prescription_id INTEGER NOT NULL,
    medicine_id INTEGER NOT NULL,
    dosage TEXT NOT NULL,
    duration_days INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    CONSTRAINT prescription_items_prescription_id_fkey FOREIGN KEY (prescription_id) REFERENCES prescriptions(id),
    CONSTRAINT prescription_items_medicine_id_fkey FOREIGN KEY (medicine_id) REFERENCES medicines(id)
);
CREATE INDEX prescription_items_prescription_id_idx ON prescription_items(prescription_id);
CREATE INDEX prescription_items_medicine_id_idx ON prescription_items(medicine_id);

CREATE TABLE lab_tests (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL,
    price DECIMAL(8, 2) NOT NULL,
    unit TEXT NOT NULL,
    ref_min DECIMAL(10, 2) NOT NULL,
    ref_max DECIMAL(10, 2) NOT NULL
);

CREATE TABLE lab_orders (
    id SERIAL PRIMARY KEY,
    lab_test_id INTEGER NOT NULL,
    doctor_id INTEGER NOT NULL,
    appointment_id INTEGER,
    admission_id INTEGER,
    status "LabOrderStatus" NOT NULL,
    ordered_at TIMESTAMP(3) NOT NULL,
    CONSTRAINT lab_orders_lab_test_id_fkey FOREIGN KEY (lab_test_id) REFERENCES lab_tests(id),
    CONSTRAINT lab_orders_doctor_id_fkey FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT lab_orders_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    CONSTRAINT lab_orders_admission_id_fkey FOREIGN KEY (admission_id) REFERENCES admissions(id)
);
CREATE INDEX lab_orders_lab_test_id_idx ON lab_orders(lab_test_id);
CREATE INDEX lab_orders_appointment_id_idx ON lab_orders(appointment_id);
CREATE INDEX lab_orders_admission_id_idx ON lab_orders(admission_id);

CREATE TABLE lab_results (
    id SERIAL PRIMARY KEY,
    lab_order_id INTEGER NOT NULL UNIQUE,
    result_value DECIMAL(10, 2) NOT NULL,
    is_abnormal BOOLEAN NOT NULL,
    resulted_at TIMESTAMP(3) NOT NULL,
    CONSTRAINT lab_results_lab_order_id_fkey FOREIGN KEY (lab_order_id) REFERENCES lab_orders(id)
);

CREATE TABLE bills (
    id SERIAL PRIMARY KEY,
    patient_id INTEGER NOT NULL,
    appointment_id INTEGER,
    admission_id INTEGER,
    patient_insurance_id INTEGER,
    total_amount DECIMAL(12, 2) NOT NULL,
    insurance_covered DECIMAL(12, 2) NOT NULL,
    status "BillStatus" NOT NULL,
    issued_at TIMESTAMP(3) NOT NULL,
    CONSTRAINT bills_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT bills_appointment_id_fkey FOREIGN KEY (appointment_id) REFERENCES appointments(id),
    CONSTRAINT bills_admission_id_fkey FOREIGN KEY (admission_id) REFERENCES admissions(id),
    CONSTRAINT bills_patient_insurance_id_fkey FOREIGN KEY (patient_insurance_id) REFERENCES patient_insurances(id)
);
CREATE INDEX bills_patient_id_idx ON bills(patient_id);
CREATE INDEX bills_appointment_id_idx ON bills(appointment_id);
CREATE INDEX bills_admission_id_idx ON bills(admission_id);

CREATE TABLE bill_items (
    id SERIAL PRIMARY KEY,
    bill_id INTEGER NOT NULL,
    item_type "BillItemType" NOT NULL,
    description TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    CONSTRAINT bill_items_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id)
);
CREATE INDEX bill_items_bill_id_idx ON bill_items(bill_id);

CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    bill_id INTEGER NOT NULL,
    amount DECIMAL(12, 2) NOT NULL,
    method "PaymentMethod" NOT NULL,
    paid_at TIMESTAMP(3) NOT NULL,
    CONSTRAINT payments_bill_id_fkey FOREIGN KEY (bill_id) REFERENCES bills(id)
);
CREATE INDEX payments_bill_id_idx ON payments(bill_id);
