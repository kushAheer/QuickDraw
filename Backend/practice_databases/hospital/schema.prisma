generator client {
    provider = "prisma-client-js"
}

datasource db {
    provider = "postgresql"
}

enum Gender {
  MALE
  FEMALE
  OTHER
}

enum Shift {
  MORNING
  EVENING
  NIGHT
}

enum WardType {
  GENERAL
  ICU
  PRIVATE
  MATERNITY
  PEDIATRIC
}

enum BedStatus {
  AVAILABLE
  OCCUPIED
  MAINTENANCE
}

enum AppointmentStatus {
  SCHEDULED
  COMPLETED
  CANCELLED
  NO_SHOW
}

enum AppointmentType {
  CONSULTATION
  FOLLOW_UP
  EMERGENCY
  CHECKUP
}

enum Severity {
  MILD
  MODERATE
  SEVERE
}

enum AdmissionStatus {
  ADMITTED
  DISCHARGED
  TRANSFERRED
}

enum MedicineForm {
  TABLET
  CAPSULE
  SYRUP
  INJECTION
}

enum LabOrderStatus {
  ORDERED
  COMPLETED
  CANCELLED
}

enum BillStatus {
  PENDING
  PARTIAL
  PAID
}

enum BillItemType {
  CONSULTATION
  MEDICINE
  LAB_TEST
  ROOM_CHARGE
  PROCEDURE
}

enum PaymentMethod {
  CASH
  CARD
  UPI
  INSURANCE
}

// ───────────── Staff & organisation ─────────────

model Department {
  id             Int     @id @default(autoincrement())
  name           String  @unique
  floor          Int
  head_doctor_id Int?    @unique

  head_doctor Doctor?  @relation("DepartmentHead", fields: [head_doctor_id], references: [id])
  doctors     Doctor[] @relation("DepartmentDoctors")
  nurses      Nurse[]
  wards       Ward[]

  @@map("departments")
}

model Specialization {
  id          Int    @id @default(autoincrement())
  name        String @unique
  description String

  doctors DoctorSpecialization[]

  @@map("specializations")
}

model Doctor {
  id               Int      @id @default(autoincrement())
  department_id    Int
  supervisor_id    Int?
  first_name       String
  last_name        String
  email            String   @unique
  phone            String
  license_number   String   @unique
  hire_date        DateTime @db.Date
  salary           Decimal  @db.Decimal(10, 2)
  consultation_fee Decimal  @db.Decimal(8, 2)
  is_active        Boolean  @default(true)

  department        Department @relation("DepartmentDoctors", fields: [department_id], references: [id])
  headed_department Department? @relation("DepartmentHead")
  supervisor        Doctor?    @relation("Supervision", fields: [supervisor_id], references: [id])
  supervisees       Doctor[]   @relation("Supervision")
  specializations   DoctorSpecialization[]
  appointments      Appointment[]
  admissions        Admission[]
  prescriptions     Prescription[]
  lab_orders        LabOrder[]

  @@index([department_id])
  @@index([supervisor_id])
  @@map("doctors")
}

model DoctorSpecialization {
  doctor_id         Int
  specialization_id Int
  certified_on      DateTime @db.Date

  doctor         Doctor         @relation(fields: [doctor_id], references: [id])
  specialization Specialization @relation(fields: [specialization_id], references: [id])

  @@id([doctor_id, specialization_id])
  @@map("doctor_specializations")
}

model Nurse {
  id            Int      @id @default(autoincrement())
  department_id Int
  first_name    String
  last_name     String
  email         String   @unique
  shift         Shift
  hire_date     DateTime @db.Date

  department Department       @relation(fields: [department_id], references: [id])
  admissions AdmissionNurse[]

  @@index([department_id])
  @@map("nurses")
}

// ───────────── Facilities ─────────────

model Ward {
  id            Int      @id @default(autoincrement())
  department_id Int
  name          String
  type          WardType

  department Department @relation(fields: [department_id], references: [id])
  beds       Bed[]

  @@index([department_id])
  @@map("wards")
}

model Bed {
  id         Int       @id @default(autoincrement())
  ward_id    Int
  bed_number String
  daily_rate Decimal   @db.Decimal(8, 2)
  status     BedStatus @default(AVAILABLE)

  ward       Ward        @relation(fields: [ward_id], references: [id])
  admissions Admission[]

  @@unique([ward_id, bed_number])
  @@map("beds")
}

// ───────────── Patients & insurance ─────────────

model Patient {
  id                      Int      @id @default(autoincrement())
  first_name              String
  last_name               String
  gender                  Gender
  date_of_birth           DateTime @db.Date
  blood_group             String
  phone                   String
  email                   String?
  city                    String
  emergency_contact_name  String
  emergency_contact_phone String
  registered_at           DateTime

  insurances    PatientInsurance[]
  appointments  Appointment[]
  admissions    Admission[]
  prescriptions Prescription[]
  bills         Bill[]

  @@index([city])
  @@map("patients")
}

model InsuranceProvider {
  id            Int    @id @default(autoincrement())
  name          String @unique
  contact_email String

  policies PatientInsurance[]

  @@map("insurance_providers")
}

model PatientInsurance {
  id               Int      @id @default(autoincrement())
  patient_id       Int
  provider_id      Int
  policy_number    String   @unique
  coverage_percent Int
  valid_from       DateTime @db.Date
  valid_to         DateTime @db.Date

  patient  Patient           @relation(fields: [patient_id], references: [id])
  provider InsuranceProvider @relation(fields: [provider_id], references: [id])
  bills    Bill[]

  @@index([patient_id])
  @@index([provider_id])
  @@map("patient_insurances")
}

// ───────────── Clinical activity ─────────────

model Appointment {
  id           Int               @id @default(autoincrement())
  patient_id   Int
  doctor_id    Int
  scheduled_at DateTime
  status       AppointmentStatus
  type         AppointmentType
  reason       String

  patient    Patient                @relation(fields: [patient_id], references: [id])
  doctor     Doctor                 @relation(fields: [doctor_id], references: [id])
  diagnoses  AppointmentDiagnosis[]
  prescriptions Prescription[]
  lab_orders LabOrder[]
  bills      Bill[]

  @@index([patient_id])
  @@index([doctor_id])
  @@index([scheduled_at])
  @@map("appointments")
}

model Diagnosis {
  id       Int    @id @default(autoincrement())
  icd_code String @unique
  name     String
  category String

  appointments AppointmentDiagnosis[]

  @@map("diagnoses")
}

model AppointmentDiagnosis {
  id             Int      @id @default(autoincrement())
  appointment_id Int
  diagnosis_id   Int
  severity       Severity
  notes          String?

  appointment Appointment @relation(fields: [appointment_id], references: [id])
  diagnosis   Diagnosis   @relation(fields: [diagnosis_id], references: [id])

  @@unique([appointment_id, diagnosis_id])
  @@map("appointment_diagnoses")
}

model Admission {
  id            Int             @id @default(autoincrement())
  patient_id    Int
  bed_id        Int
  doctor_id     Int
  admitted_at   DateTime
  discharged_at DateTime?
  status        AdmissionStatus
  reason        String

  patient    Patient          @relation(fields: [patient_id], references: [id])
  bed        Bed              @relation(fields: [bed_id], references: [id])
  doctor     Doctor           @relation(fields: [doctor_id], references: [id])
  nurses     AdmissionNurse[]
  lab_orders LabOrder[]
  bills      Bill[]

  @@index([patient_id])
  @@index([bed_id])
  @@index([doctor_id])
  @@map("admissions")
}

model AdmissionNurse {
  admission_id Int
  nurse_id     Int

  admission Admission @relation(fields: [admission_id], references: [id])
  nurse     Nurse     @relation(fields: [nurse_id], references: [id])

  @@id([admission_id, nurse_id])
  @@map("admission_nurses")
}

// ───────────── Pharmacy ─────────────

model Manufacturer {
  id      Int    @id @default(autoincrement())
  name    String @unique
  country String

  medicines Medicine[]

  @@map("manufacturers")
}

model Medicine {
  id              Int          @id @default(autoincrement())
  manufacturer_id Int
  name            String       @unique
  form            MedicineForm
  price           Decimal      @db.Decimal(8, 2)

  manufacturer Manufacturer        @relation(fields: [manufacturer_id], references: [id])
  items        PrescriptionItem[]

  @@index([manufacturer_id])
  @@map("medicines")
}

model Prescription {
  id             Int      @id @default(autoincrement())
  appointment_id Int
  patient_id     Int
  doctor_id      Int
  issued_at      DateTime
  notes          String?

  appointment Appointment        @relation(fields: [appointment_id], references: [id])
  patient     Patient            @relation(fields: [patient_id], references: [id])
  doctor      Doctor             @relation(fields: [doctor_id], references: [id])
  items       PrescriptionItem[]

  @@index([appointment_id])
  @@index([patient_id])
  @@index([doctor_id])
  @@map("prescriptions")
}

model PrescriptionItem {
  id              Int    @id @default(autoincrement())
  prescription_id Int
  medicine_id     Int
  dosage          String
  duration_days   Int
  quantity        Int

  prescription Prescription @relation(fields: [prescription_id], references: [id])
  medicine     Medicine     @relation(fields: [medicine_id], references: [id])

  @@index([prescription_id])
  @@index([medicine_id])
  @@map("prescription_items")
}

// ───────────── Laboratory ─────────────

model LabTest {
  id       Int     @id @default(autoincrement())
  name     String  @unique
  category String
  price    Decimal @db.Decimal(8, 2)
  unit     String
  ref_min  Decimal @db.Decimal(10, 2)
  ref_max  Decimal @db.Decimal(10, 2)

  orders LabOrder[]

  @@map("lab_tests")
}

model LabOrder {
  id             Int            @id @default(autoincrement())
  lab_test_id    Int
  doctor_id      Int
  appointment_id Int?
  admission_id   Int?
  status         LabOrderStatus
  ordered_at     DateTime

  lab_test    LabTest      @relation(fields: [lab_test_id], references: [id])
  doctor      Doctor       @relation(fields: [doctor_id], references: [id])
  appointment Appointment? @relation(fields: [appointment_id], references: [id])
  admission   Admission?   @relation(fields: [admission_id], references: [id])
  result      LabResult?

  @@index([lab_test_id])
  @@index([appointment_id])
  @@index([admission_id])
  @@map("lab_orders")
}

model LabResult {
  id           Int      @id @default(autoincrement())
  lab_order_id Int      @unique
  result_value Decimal  @db.Decimal(10, 2)
  is_abnormal  Boolean
  resulted_at  DateTime

  lab_order LabOrder @relation(fields: [lab_order_id], references: [id])

  @@map("lab_results")
}

// ───────────── Billing ─────────────

model Bill {
  id                   Int        @id @default(autoincrement())
  patient_id           Int
  appointment_id       Int?
  admission_id         Int?
  patient_insurance_id Int?
  total_amount         Decimal    @db.Decimal(12, 2)
  insurance_covered    Decimal    @db.Decimal(12, 2)
  status               BillStatus
  issued_at            DateTime

  patient           Patient           @relation(fields: [patient_id], references: [id])
  appointment       Appointment?      @relation(fields: [appointment_id], references: [id])
  admission         Admission?        @relation(fields: [admission_id], references: [id])
  patient_insurance PatientInsurance? @relation(fields: [patient_insurance_id], references: [id])
  items             BillItem[]
  payments          Payment[]

  @@index([patient_id])
  @@index([appointment_id])
  @@index([admission_id])
  @@map("bills")
}

model BillItem {
  id          Int          @id @default(autoincrement())
  bill_id     Int
  item_type   BillItemType
  description String
  quantity    Int
  unit_price  Decimal      @db.Decimal(10, 2)
  amount      Decimal      @db.Decimal(12, 2)

  bill Bill @relation(fields: [bill_id], references: [id])

  @@index([bill_id])
  @@map("bill_items")
}

model Payment {
  id      Int           @id @default(autoincrement())
  bill_id Int
  amount  Decimal       @db.Decimal(12, 2)
  method  PaymentMethod
  paid_at DateTime

  bill Bill @relation(fields: [bill_id], references: [id])

  @@index([bill_id])
  @@map("payments")
}
