require('dotenv').config();
const { PrismaClient } = require('../generated/client');
const { faker } = require('@faker-js/faker');

const prisma = new PrismaClient();
faker.seed(42); // same data every run

// ───────────── helpers ─────────────
const NOW = new Date();
const pick = (arr) => faker.helpers.arrayElement(arr);
const sample = (arr, n) => faker.helpers.arrayElements(arr, n);
const range = (n) => Array.from({ length: n }, (_, i) => i + 1);
const r2 = (n) => Math.round(n * 100) / 100;
const money = (min, max) => r2(faker.number.float({ min, max }));
const int = (min, max) => faker.number.int({ min, max });
const chance = (p) => faker.number.float({ min: 0, max: 1 }) < p;
const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
const cap = (d) => (d > NOW ? NOW : d);
const weighted = (pairs) =>
  faker.helpers.weightedArrayElement(pairs.map(([value, weight]) => ({ value, weight })));
const groupBy = (arr, key) =>
  arr.reduce((m, x) => {
    if (x[key] != null) (m.get(x[key]) ?? m.set(x[key], []).get(x[key])).push(x);
    return m;
  }, new Map());

async function insert(model, rows) {
  for (let i = 0; i < rows.length; i += 1000) {
    await prisma[model].createMany({ data: rows.slice(i, i + 1000) });
  }
  console.log(`  ✓ ${model.padEnd(22)} ${rows.length}`);
}

const TABLES = [
  'payments', 'bill_items', 'bills', 'lab_results', 'lab_orders', 'lab_tests',
  'prescription_items', 'prescriptions', 'medicines', 'manufacturers',
  'admission_nurses', 'admissions', 'appointment_diagnoses', 'diagnoses',
  'appointments', 'patient_insurances', 'insurance_providers', 'patients',
  'beds', 'wards', 'nurses', 'doctor_specializations', 'doctors',
  'specializations', 'departments',
];
const TABLES_WITH_ID = TABLES.filter((t) => !['doctor_specializations', 'admission_nurses'].includes(t));

// ───────────── static reference data ─────────────
const DEPARTMENTS = ['Cardiology', 'Neurology', 'Orthopedics', 'Pediatrics', 'Oncology', 'Dermatology', 'Gynecology', 'Emergency', 'Radiology', 'General Medicine'];
const SPECIALIZATIONS = ['Interventional Cardiology', 'Electrophysiology', 'Neurosurgery', 'Stroke Medicine', 'Joint Replacement', 'Sports Medicine', 'Neonatology', 'Pediatric Surgery', 'Medical Oncology', 'Radiation Oncology', 'Cosmetic Dermatology', 'Obstetrics', 'Critical Care', 'Diagnostic Radiology', 'Internal Medicine'];
const CITIES = ['Delhi', 'Noida', 'Gurugram', 'Ghaziabad', 'Faridabad', 'Mumbai', 'Pune', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Jaipur', 'Lucknow', 'Chandigarh'];
const BLOOD = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const INSURERS = ['Star Health', 'HDFC Ergo', 'ICICI Lombard', 'Niva Bupa', 'Care Health', 'Bajaj Allianz', 'New India Assurance', 'Tata AIG'];
const REASONS = ['Chest pain', 'Persistent cough', 'Fever for 3 days', 'Back pain', 'Skin rash', 'Routine checkup', 'Follow-up after surgery', 'Headache', 'Joint pain', 'Abdominal pain', 'High blood pressure review', 'Diabetes review'];
const DIAGNOSES = [
  ['I10', 'Essential hypertension', 'Cardiovascular'], ['E11', 'Type 2 diabetes mellitus', 'Endocrine'],
  ['J45', 'Asthma', 'Respiratory'], ['M54', 'Dorsalgia (back pain)', 'Musculoskeletal'],
  ['K29', 'Gastritis', 'Digestive'], ['J06', 'Acute upper respiratory infection', 'Respiratory'],
  ['N39', 'Urinary tract infection', 'Genitourinary'], ['G43', 'Migraine', 'Neurological'],
  ['L20', 'Atopic dermatitis', 'Dermatological'], ['F41', 'Anxiety disorder', 'Mental health'],
  ['I25', 'Chronic ischemic heart disease', 'Cardiovascular'], ['M17', 'Knee osteoarthritis', 'Musculoskeletal'],
  ['E78', 'Hyperlipidemia', 'Endocrine'], ['D50', 'Iron deficiency anemia', 'Hematological'],
  ['B34', 'Viral infection', 'Infectious'], ['R51', 'Headache', 'Neurological'],
  ['J18', 'Pneumonia', 'Respiratory'], ['K21', 'GERD', 'Digestive'],
  ['C50', 'Breast cancer', 'Oncological'], ['O80', 'Normal delivery', 'Obstetric'],
  ['S52', 'Forearm fracture', 'Injury'], ['A09', 'Gastroenteritis', 'Infectious'],
  ['E03', 'Hypothyroidism', 'Endocrine'], ['L70', 'Acne', 'Dermatological'], ['H10', 'Conjunctivitis', 'Eye'],
];
const GENERICS = ['Paracetamol', 'Amoxicillin', 'Metformin', 'Atorvastatin', 'Amlodipine', 'Omeprazole', 'Cetirizine', 'Azithromycin', 'Ibuprofen', 'Pantoprazole', 'Losartan', 'Salbutamol', 'Levothyroxine', 'Aspirin', 'Clopidogrel', 'Diclofenac', 'Ciprofloxacin', 'Montelukast', 'Insulin Glargine', 'Prednisolone'];
const STRENGTHS = ['250mg', '500mg', '1000mg'];
const LAB_TESTS = [
  ['Hemoglobin', 'Hematology', 250, 'g/dL', 12, 17], ['WBC Count', 'Hematology', 300, '10^3/uL', 4, 11],
  ['Platelet Count', 'Hematology', 300, '10^3/uL', 150, 450], ['Fasting Glucose', 'Biochemistry', 150, 'mg/dL', 70, 100],
  ['HbA1c', 'Biochemistry', 600, '%', 4, 5.7], ['Total Cholesterol', 'Lipid', 450, 'mg/dL', 125, 200],
  ['LDL Cholesterol', 'Lipid', 450, 'mg/dL', 0, 100], ['HDL Cholesterol', 'Lipid', 450, 'mg/dL', 40, 60],
  ['Triglycerides', 'Lipid', 400, 'mg/dL', 0, 150], ['Creatinine', 'Renal', 300, 'mg/dL', 0.6, 1.3],
  ['Urea', 'Renal', 250, 'mg/dL', 7, 20], ['SGPT (ALT)', 'Liver', 350, 'U/L', 7, 56],
  ['SGOT (AST)', 'Liver', 350, 'U/L', 10, 40], ['Bilirubin Total', 'Liver', 300, 'mg/dL', 0.1, 1.2],
  ['TSH', 'Thyroid', 500, 'mIU/L', 0.4, 4], ['Vitamin D', 'Vitamins', 1200, 'ng/mL', 30, 100],
  ['Vitamin B12', 'Vitamins', 900, 'pg/mL', 200, 900], ['CRP', 'Inflammation', 500, 'mg/L', 0, 10],
  ['Sodium', 'Electrolytes', 200, 'mmol/L', 135, 145], ['Potassium', 'Electrolytes', 200, 'mmol/L', 3.5, 5.1],
];
const BED_RATE = { GENERAL: 1500, ICU: 9000, PRIVATE: 5000, MATERNITY: 3500, PEDIATRIC: 2500 };

// ───────────── main ─────────────
async function main() {
  console.log('Resetting tables...');
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${TABLES.join(', ')} RESTART IDENTITY CASCADE`);

  console.log('Seeding...');

  // Departments & doctors
  const departments = DEPARTMENTS.map((name, i) => ({ id: i + 1, name, floor: (i % 5) + 1, head_doctor_id: null }));
  await insert('department', departments);

  const specializations = SPECIALIZATIONS.map((name, i) => ({ id: i + 1, name, description: `${name} services and procedures` }));
  await insert('specialization', specializations);

  // first 10 doctors are senior (one per department), the rest report to one of them
  const doctors = range(50).map((id) => ({
    id,
    department_id: id <= 10 ? id : pick(departments).id,
    supervisor_id: id <= 10 ? null : int(1, 10),
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    email: `doctor${id}@citycare.test`,
    phone: '9' + faker.string.numeric(9),
    license_number: `MCI-${100000 + id}`,
    hire_date: faker.date.past({ years: 20 }),
    salary: money(80000, 400000),
    consultation_fee: money(300, 2500),
    is_active: chance(0.95),
  }));
  await insert('doctor', doctors);

  for (const d of departments) {
    await prisma.department.update({ where: { id: d.id }, data: { head_doctor_id: d.id } });
  }
  console.log('  ✓ department heads assigned');

  const doctorSpecs = doctors.flatMap((d) =>
    sample(specializations, int(1, 3)).map((s) => ({
      doctor_id: d.id, specialization_id: s.id, certified_on: faker.date.past({ years: 15 }),
    })),
  );
  await insert('doctorSpecialization', doctorSpecs);

  const nurses = range(80).map((id) => ({
    id,
    department_id: pick(departments).id,
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    email: `nurse${id}@citycare.test`,
    shift: pick(['MORNING', 'EVENING', 'NIGHT']),
    hire_date: faker.date.past({ years: 12 }),
  }));
  await insert('nurse', nurses);

  // Wards & beds
  const wards = [];
  departments.forEach((dept) => {
    const n = int(2, 3);
    for (let k = 1; k <= n; k++) {
      const type = dept.name === 'Pediatrics' ? 'PEDIATRIC' : dept.name === 'Gynecology' ? 'MATERNITY' : pick(['GENERAL', 'GENERAL', 'ICU', 'PRIVATE']);
      wards.push({ id: wards.length + 1, department_id: dept.id, name: `${dept.name} Ward ${k}`, type });
    }
  });
  await insert('ward', wards);

  const beds = [];
  wards.forEach((w) => {
    const n = int(8, 12);
    for (let k = 1; k <= n; k++) {
      beds.push({
        id: beds.length + 1, ward_id: w.id, bed_number: `W${w.id}-B${k}`,
        daily_rate: r2(BED_RATE[w.type] * faker.number.float({ min: 0.9, max: 1.2 })),
        status: weighted([['AVAILABLE', 60], ['OCCUPIED', 35], ['MAINTENANCE', 5]]),
      });
    }
  });
  await insert('bed', beds);
  const bedById = new Map(beds.map((b) => [b.id, b]));

  // Patients & insurance
  const patients = range(500).map((id) => ({
    id,
    first_name: faker.person.firstName(),
    last_name: faker.person.lastName(),
    gender: weighted([['MALE', 48], ['FEMALE', 48], ['OTHER', 4]]),
    date_of_birth: faker.date.birthdate({ min: 1, max: 90, mode: 'age' }),
    blood_group: pick(BLOOD),
    phone: '9' + faker.string.numeric(9),
    email: chance(0.7) ? `patient${id}@mail.test` : null,
    city: pick(CITIES),
    emergency_contact_name: faker.person.fullName(),
    emergency_contact_phone: '9' + faker.string.numeric(9),
    registered_at: faker.date.past({ years: 4 }),
  }));
  await insert('patient', patients);

  const providers = INSURERS.map((name, i) => ({ id: i + 1, name, contact_email: `claims@${name.toLowerCase().replace(/[^a-z]/g, '')}.test` }));
  await insert('insuranceProvider', providers);

  const insurances = [];
  patients.forEach((p) => {
    if (chance(0.6)) {
      const valid_from = faker.date.past({ years: 3 });
      insurances.push({
        id: insurances.length + 1, patient_id: p.id, provider_id: pick(providers).id,
        policy_number: `POL-${String(insurances.length + 1).padStart(6, '0')}`,
        coverage_percent: pick([50, 60, 70, 80, 90]),
        valid_from, valid_to: addDays(valid_from, pick([365, 730, 1095])),
      });
    }
  });
  await insert('patientInsurance', insurances);
  const insByPatient = groupBy(insurances, 'patient_id');

  // Appointments, diagnoses
  const appointments = range(3000).map((id) => {
    const scheduled_at = faker.date.between({ from: addDays(NOW, -730), to: addDays(NOW, 60) });
    const status = scheduled_at < NOW ? weighted([['COMPLETED', 80], ['CANCELLED', 12], ['NO_SHOW', 8]]) : 'SCHEDULED';
    return {
      id, patient_id: pick(patients).id, doctor_id: pick(doctors).id, scheduled_at, status,
      type: weighted([['CONSULTATION', 50], ['FOLLOW_UP', 25], ['CHECKUP', 18], ['EMERGENCY', 7]]),
      reason: pick(REASONS),
    };
  });
  await insert('appointment', appointments);
  const completed = appointments.filter((a) => a.status === 'COMPLETED');

  const diagnoses = DIAGNOSES.map(([icd_code, name, category], i) => ({ id: i + 1, icd_code, name, category }));
  await insert('diagnosis', diagnoses);

  const apptDiagnoses = [];
  completed.forEach((a) => {
    if (chance(0.7)) {
      sample(diagnoses, int(1, 2)).forEach((d) =>
        apptDiagnoses.push({
          id: apptDiagnoses.length + 1, appointment_id: a.id, diagnosis_id: d.id,
          severity: weighted([['MILD', 50], ['MODERATE', 35], ['SEVERE', 15]]),
          notes: chance(0.4) ? faker.lorem.sentence() : null,
        }),
      );
    }
  });
  await insert('appointmentDiagnosis', apptDiagnoses);

  // Admissions
  const admissions = range(300).map((id) => {
    const admitted_at = faker.date.between({ from: addDays(NOW, -700), to: addDays(NOW, -1) });
    const stillIn = admitted_at > addDays(NOW, -10) && chance(0.5);
    return {
      id, patient_id: pick(patients).id, bed_id: pick(beds).id, doctor_id: pick(doctors).id,
      admitted_at,
      discharged_at: stillIn ? null : cap(addDays(admitted_at, int(1, 14))),
      status: stillIn ? 'ADMITTED' : weighted([['DISCHARGED', 92], ['TRANSFERRED', 8]]),
      reason: pick(REASONS),
    };
  });
  await insert('admission', admissions);

  const admissionNurses = admissions.flatMap((a) =>
    sample(nurses, int(2, 3)).map((n) => ({ admission_id: a.id, nurse_id: n.id })),
  );
  await insert('admissionNurse', admissionNurses);

  // Pharmacy
  const manufacturers = range(10).map((id) => ({ id, name: `${faker.company.name()} Pharma ${id}`, country: pick(['India', 'USA', 'Germany', 'Switzerland', 'UK']) }));
  await insert('manufacturer', manufacturers);

  const medicines = [];
  GENERICS.forEach((g) =>
    STRENGTHS.forEach((s) =>
      medicines.push({
        id: medicines.length + 1, manufacturer_id: pick(manufacturers).id, name: `${g} ${s}`,
        form: g.startsWith('Insulin') ? 'INJECTION' : pick(['TABLET', 'CAPSULE', 'SYRUP', 'TABLET']),
        price: money(5, 500),
      }),
    ),
  );
  await insert('medicine', medicines);
  const medById = new Map(medicines.map((m) => [m.id, m]));

  const prescriptions = [];
  const prescriptionItems = [];
  completed.forEach((a) => {
    if (chance(0.6)) {
      const id = prescriptions.length + 1;
      prescriptions.push({ id, appointment_id: a.id, patient_id: a.patient_id, doctor_id: a.doctor_id, issued_at: a.scheduled_at, notes: chance(0.3) ? faker.lorem.sentence() : null });
      sample(medicines, int(1, 4)).forEach((m) =>
        prescriptionItems.push({
          id: prescriptionItems.length + 1, prescription_id: id, medicine_id: m.id,
          dosage: pick(['1-0-1', '1-1-1', '0-0-1', '1-0-0']), duration_days: pick([3, 5, 7, 10, 14, 30]), quantity: int(6, 60),
        }),
      );
    }
  });
  await insert('prescription', prescriptions);
  await insert('prescriptionItem', prescriptionItems);

  // Laboratory
  const labTests = LAB_TESTS.map(([name, category, price, unit, ref_min, ref_max], i) => ({ id: i + 1, name, category, price, unit, ref_min, ref_max }));
  await insert('labTest', labTests);
  const labById = new Map(labTests.map((t) => [t.id, t]));

  const labOrders = [];
  const labResults = [];
  const addLabOrder = (test, doctor_id, appointment_id, admission_id, ordered_at) => {
    const id = labOrders.length + 1;
    const status = weighted([['COMPLETED', 90], ['ORDERED', 5], ['CANCELLED', 5]]);
    labOrders.push({ id, lab_test_id: test.id, doctor_id, appointment_id, admission_id, status, ordered_at });
    if (status === 'COMPLETED') {
      const min = Number(test.ref_min), max = Number(test.ref_max);
      const value = chance(0.25) ? r2(chance(0.5) ? min * 0.6 : max * 1.5) : money(min, max);
      labResults.push({ id: labResults.length + 1, lab_order_id: id, result_value: value, is_abnormal: value < min || value > max, resulted_at: cap(addDays(ordered_at, 1)) });
    }
  };
  completed.forEach((a) => {
    if (chance(0.35)) sample(labTests, int(1, 2)).forEach((t) => addLabOrder(t, a.doctor_id, a.id, null, a.scheduled_at));
  });
  admissions.forEach((a) => sample(labTests, int(1, 3)).forEach((t) => addLabOrder(t, a.doctor_id, null, a.id, a.admitted_at)));
  await insert('labOrder', labOrders);
  await insert('labResult', labResults);

  // Billing
  const doctorById = new Map(doctors.map((d) => [d.id, d]));
  const rxByAppt = new Map(prescriptions.map((p) => [p.appointment_id, p.id]));
  const rxItemsByRx = groupBy(prescriptionItems, 'prescription_id');
  const labByAppt = groupBy(labOrders, 'appointment_id');
  const labByAdm = groupBy(labOrders, 'admission_id');

  const bills = [], billItems = [], payments = [];
  const labItems = (orders = []) =>
    orders.filter((o) => o.status === 'COMPLETED').map((o) => {
      const t = labById.get(o.lab_test_id);
      return { item_type: 'LAB_TEST', description: t.name, quantity: 1, unit_price: t.price, amount: t.price };
    });

  const addBill = ({ patient_id, appointment_id = null, admission_id = null, issued_at, items }) => {
    const id = bills.length + 1;
    const total = r2(items.reduce((s, i) => s + i.amount, 0));
    const ins = (insByPatient.get(patient_id) || []).find((i) => i.valid_from <= issued_at && i.valid_to >= issued_at);
    const covered = ins ? r2((total * ins.coverage_percent) / 100) : 0;
    const payable = r2(total - covered);
    const status = weighted([['PAID', 70], ['PARTIAL', 15], ['PENDING', 15]]);
    bills.push({ id, patient_id, appointment_id, admission_id, patient_insurance_id: ins ? ins.id : null, total_amount: total, insurance_covered: covered, status, issued_at });
    items.forEach((i) => billItems.push({ id: billItems.length + 1, bill_id: id, ...i }));

    const pay = (amount, method, paid_at) => payments.push({ id: payments.length + 1, bill_id: id, amount, method, paid_at: cap(paid_at) });
    if (status !== 'PENDING') {
      if (covered > 0) pay(covered, 'INSURANCE', addDays(issued_at, int(3, 20)));
      const patientPays = status === 'PAID' ? payable : r2(payable * 0.5);
      if (patientPays > 0) pay(patientPays, pick(['CASH', 'CARD', 'UPI']), addDays(issued_at, int(0, 10)));
    }
  };

  completed.forEach((a) => {
    const items = [{ item_type: 'CONSULTATION', description: 'Doctor consultation', quantity: 1, unit_price: doctorById.get(a.doctor_id).consultation_fee, amount: doctorById.get(a.doctor_id).consultation_fee }];
    const rx = rxByAppt.get(a.id);
    (rxItemsByRx.get(rx) || []).forEach((pi) => {
      const m = medById.get(pi.medicine_id);
      items.push({ item_type: 'MEDICINE', description: m.name, quantity: pi.quantity, unit_price: m.price, amount: r2(m.price * pi.quantity) });
    });
    items.push(...labItems(labByAppt.get(a.id)));
    addBill({ patient_id: a.patient_id, appointment_id: a.id, issued_at: a.scheduled_at, items });
  });

  admissions.filter((a) => a.discharged_at).forEach((a) => {
    const days = Math.max(1, Math.ceil((a.discharged_at - a.admitted_at) / 86400000));
    const rate = bedById.get(a.bed_id).daily_rate;
    const items = [{ item_type: 'ROOM_CHARGE', description: `Room charges (${days} days)`, quantity: days, unit_price: rate, amount: r2(rate * days) }];
    if (chance(0.5)) { const p = money(5000, 150000); items.push({ item_type: 'PROCEDURE', description: 'Surgical / medical procedure', quantity: 1, unit_price: p, amount: p }); }
    items.push(...labItems(labByAdm.get(a.id)));
    addBill({ patient_id: a.patient_id, admission_id: a.id, issued_at: a.discharged_at, items });
  });

  await insert('bill', bills);
  await insert('billItem', billItems);
  await insert('payment', payments);

  // keep auto-increment sequences in sync with the explicit ids we inserted
  for (const t of TABLES_WITH_ID) {
    await prisma.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('${t}', 'id'), COALESCE((SELECT MAX(id) FROM ${t}), 1))`);
  }
  console.log('Done ✅');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
