/**
 * Fills a running API with realistic demo data for screenshots and viva demos.
 * Usage:  node scripts/seed-demo.js            (API at http://localhost:5000/api)
 *         API_URL=http://host:5000/api node scripts/seed-demo.js
 * Every account uses the password "password123". Re-running adds a fresh set.
 */
const API = process.env.API_URL || 'http://localhost:5000/api';
const tag = Date.now().toString(36).slice(-4);
const PASS = 'password123';

async function call(method, path, body, token) {
  const res = await fetch(API + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${data && data.message}`);
  return data;
}
const post = (p, b, t) => call('POST', p, b, t);
const patch = (p, b, t) => call('PATCH', p, b, t);
const get = (p, t) => call('GET', p, undefined, t);
const days = (n) => new Date(Date.now() + n * 86400000).toISOString();

(async () => {
  const company = await post('/auth/register/industry', { name: 'Hamza Qureshi', email: `company_${tag}@demo.com`, password: PASS, company_name: 'Acme Agritech' });
  const company2 = await post('/auth/register/industry', { name: 'Ayesha Malik', email: `company2_${tag}@demo.com`, password: PASS, company_name: 'Indus Health Labs' });
  const uetAdmin = await post('/auth/register/university', { name: 'Dr. Imran Shah', email: `uet_${tag}@demo.com`, password: PASS, university_name: `UET Mardan ${tag}`, city: 'Mardan' });
  const nustAdmin = await post('/auth/register/university', { name: 'Dr. Sana Javed', email: `nust_${tag}@demo.com`, password: PASS, university_name: `NUST ${tag}`, city: 'Islamabad' });
  const unis = await get('/universities');
  const uet = unis.find((u) => u.name === `UET Mardan ${tag}`).id;
  const nust = unis.find((u) => u.name === `NUST ${tag}`).id;

  const people = [
    ['Sara Khan', uet, 'Computer Science', ['react', 'node', 'postgresql']],
    ['Ali Raza', uet, 'Software Engineering', ['python', 'machine learning']],
    ['Hina Noor', uet, 'Electrical Engineering', ['iot', 'embedded c']],
    ['Bilal Ahmed', uet, 'Computer Science', ['flutter', 'firebase']],
    ['Zainab Tariq', nust, 'Mechatronics', ['iot', 'cad', 'python']],
    ['Usman Ghani', nust, 'Computer Science', ['react', 'design']],
  ];
  const students = [];
  for (const [i, [name, uni, dept, skills]] of people.entries()) {
    const r = await post('/auth/register/student', { name, email: `s${i}_${tag}@demo.com`, password: PASS, university_id: uni, department: dept, skills });
    students.push({ name, uni, token: r.token });
  }
  const verifyAll = async (adminToken, skip = '') => {
    const list = await get('/students', adminToken);
    for (const s of list.filter((x) => x.name !== skip)) await patch(`/students/${s.id}/verify`, { is_verified: true }, adminToken);
    return list;
  };
  const uetStudents = await verifyAll(uetAdmin.token, 'Bilal Ahmed'); // leave one student waiting for verification
  await verifyAll(nustAdmin.token);
  const sid = (name) => uetStudents.find((s) => s.name === name).id;

  const mk = (token, b) => post('/projects', b, token);
  const p1 = await mk(company.token, { title: 'Smart irrigation controller for small farms', description: 'Design a low-cost controller that reads soil moisture and schedules irrigation. It must work with patchy mobile coverage and run on a small solar panel.\n\nDeliverables: firmware, a simple web dashboard and a short field-test report.', skills_required: ['iot', 'embedded c', 'react', 'node'], budget: 5000, deadline: days(120).slice(0, 10), interest_deadline: days(2), application_deadline: days(9) });
  const p2 = await mk(company.token, { title: 'Crop disease detection from leaf photos', description: 'Train a lightweight model that flags common wheat and maize diseases from phone photos, with an Android-friendly export.', skills_required: ['python', 'machine learning'], budget: 3500, deadline: days(90).slice(0, 10), interest_deadline: days(12), application_deadline: days(20) });
  await mk(company2.token, { title: 'Patient queue display for rural clinics', description: 'A simple web app that shows the live patient queue on a TV and lets the receptionist call the next patient from a phone.', skills_required: ['react', 'node', 'design'], budget: 2000, deadline: days(60).slice(0, 10), interest_deadline: days(6), application_deadline: days(14) });
  await mk(company2.token, { title: 'Cold-chain temperature logger', description: 'Battery-powered logger that records vaccine fridge temperatures and uploads them when a phone is nearby.', skills_required: ['iot', 'flutter'], budget: 4200, deadline: days(150).slice(0, 10), interest_deadline: days(20), application_deadline: days(30) });

  // Full flow on p1: interest -> shortlist -> apply -> award -> assign -> milestones
  const s = (n) => students.find((x) => x.name === n).token;
  await post(`/projects/${p1.id}/interest`, { message: 'I built a React + Node dashboard for my FYP and can own the web side.' }, s('Sara Khan'));
  await post(`/projects/${p1.id}/interest`, { message: 'I have worked with ESP32 soil sensors in the embedded lab.' }, s('Hina Noor'));
  await post(`/projects/${p1.id}/interest`, { message: 'Interested in the data side.' }, s('Ali Raza'));
  await post(`/projects/${p1.id}/interest`, { message: 'Our mechatronics lab has an irrigation test rig.' }, s('Zainab Tariq'));
  await post(`/projects/${p2.id}/interest`, { message: 'ML is my focus area.' }, s('Ali Raza'));

  const ints = await get(`/projects/${p1.id}/interests`, uetAdmin.token);
  for (const i of ints.filter((x) => x.name !== 'Ali Raza')) await patch(`/interests/${i.id}/status`, { status: 'shortlisted' }, uetAdmin.token);
  await post(`/projects/${p1.id}/apply`, { note: 'Two final-year students with web and embedded experience, supervised by the IoT lab. Plan: 2 weeks research, 6 weeks prototype, 2 weeks field test.', student_ids: [sid('Sara Khan'), sid('Hina Noor')] }, uetAdmin.token);
  const nInts = await get(`/projects/${p1.id}/interests`, nustAdmin.token);
  await patch(`/interests/${nInts[0].id}/status`, { status: 'shortlisted' }, nustAdmin.token);
  await post(`/projects/${p1.id}/apply`, { note: 'Mechatronics team with access to a hardware test rig.', student_ids: [nInts[0].student_id] }, nustAdmin.token);

  const apps = await get(`/projects/${p1.id}/applications`, company.token);
  await post(`/projects/${p1.id}/award`, { application_id: apps.find((a) => a.university_id === uet).id }, company.token);
  await post(`/projects/${p1.id}/assign`, { student_ids: [sid('Sara Khan'), sid('Hina Noor')] }, uetAdmin.token);

  const ms = [];
  for (const [title, d] of [['Requirements & field visit', 14], ['Sensor firmware', 40], ['Dashboard prototype', 70], ['Pilot on two farms', 100], ['Final report', 118]]) {
    ms.push(await post(`/projects/${p1.id}/milestones`, { title, due_date: days(d).slice(0, 10) }, s('Sara Khan')));
  }
  await patch(`/milestones/${ms[0].id}`, { status: 'completed' }, s('Sara Khan'));
  await patch(`/milestones/${ms[1].id}`, { status: 'completed' }, s('Hina Noor'));
  await patch(`/milestones/${ms[2].id}`, { status: 'in_progress' }, s('Sara Khan'));

  await post(`/projects/${p1.id}/comments`, { body: 'Firmware is flashed on three test nodes. Readings look stable.' }, s('Hina Noor'));
  await post(`/projects/${p1.id}/comments`, { body: 'Great progress. Can we see the dashboard on Friday?' }, company.token);
  await post(`/projects/${p1.id}/comments`, { body: 'Yes — we will share a link by Thursday evening.' }, s('Sara Khan'));
  await post(`/projects/${p1.id}/files`, { file_name: 'Requirements document', file_url: 'https://example.com/requirements.pdf' }, s('Sara Khan'));
  await post(`/projects/${p1.id}/files`, { file_name: 'Firmware repository', file_url: 'https://example.com/firmware' }, s('Hina Noor'));

  console.log(JSON.stringify({ password: PASS, company: `company_${tag}@demo.com`, uniAdmin: `uet_${tag}@demo.com`, student: `s0_${tag}@demo.com`, project: p1.id }, null, 2));
})().catch((e) => { console.error(e.message); process.exit(1); });
