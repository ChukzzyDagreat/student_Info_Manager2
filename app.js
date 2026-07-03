// ── DATA LAYER (OOP simulation) ──
class Student {
  constructor(id, firstName, lastName, matric, department, level, gpa, gender, email) {
    this.id         = id;
    this.firstName  = firstName;
    this.lastName   = lastName;
    this.matric     = matric;
    this.department = department;
    this.level      = level;
    this.gpa        = parseFloat(gpa) || 0;
    this.gender     = gender || 'N/A';
    this.email      = email || 'N/A';
    this.createdAt  = new Date().toISOString();
  }
  getFullName()  { return `${this.firstName} ${this.lastName}`; }
  getClass() {
    if(this.gpa >= 4.5) return 'First Class';
    if(this.gpa >= 3.5) return 'Second Class Upper';
    if(this.gpa >= 2.4) return 'Second Class Lower';
    if(this.gpa >= 1.5) return 'Third Class';
    if(this.gpa >  0)   return 'Pass';
    return 'N/A';
  }
  toString() {
    return `[${String(this.id).padStart(3,'0')}] ${this.getFullName().padEnd(24)} | ${this.matric.padEnd(18)} | ${this.department.padEnd(22)} | ${this.level.padEnd(5)} | GPA: ${this.gpa.toFixed(2)} | ${this.getClass()}`;
  }
}

class StudentManager {
  constructor() {
    this.students = [];
    this.nextId   = 1;
    this.load();
    if(this.students.length === 0) this.seed();
  }
  seed() {
    const data = [
      ['Adaeze','Nwosu','2022/CS/0001','Computer Science','200L',4.78,'Female','ada@uni.edu.ng'],
      ['Tunde','Adesanya','2021/EE/0023','Electrical Engineering','300L',3.92,'Male','tunde@uni.edu.ng'],
      ['Ngozi','Okafor','2023/CS/0007','Computer Science','100L',4.20,'Female','ngozi@uni.edu.ng'],
      ['Emeka','Chukwu','2020/ME/0045','Mechanical Engineering','400L',2.85,'Male','emeka@uni.edu.ng'],
      ['Fatima','Bello','2022/LAW/0011','Law','200L',4.50,'Female','fatima@uni.edu.ng'],
    ];
    data.forEach(d => this.add(...d));
  }
  save() {
    localStorage.setItem('sim_students_cli', JSON.stringify(this.students));
    localStorage.setItem('sim_nextid_cli', this.nextId);
  }
  load() {
    const raw = localStorage.getItem('sim_students_cli');
    const nid = localStorage.getItem('sim_nextid_cli');
    if(raw) {
      const arr = JSON.parse(raw);
      this.students = arr.map(s => Object.assign(new Student(0,'','','','','',0,'',''), s));
      this.nextId   = parseInt(nid) || (this.students.length + 1);
    }
  }
  add(fn, ln, mat, dept, lvl, gpa, gender, email) {
    const s = new Student(this.nextId++, fn, ln, mat, dept, lvl, gpa, gender, email);
    this.students.push(s); this.save(); return s;
  }
  findById(id)     { return this.students.find(s => s.id === parseInt(id)); }
  findByMatric(m)  { return this.students.find(s => s.matric.toLowerCase() === m.toLowerCase()); }
  search(q)        { q = q.toLowerCase(); return this.students.filter(s => s.getFullName().toLowerCase().includes(q) || s.matric.toLowerCase().includes(q) || s.department.toLowerCase().includes(q)); }
  update(id, data) {
    const s = this.findById(id);
    if(!s) return null;
    Object.assign(s, data); this.save(); return s;
  }
  delete(id) {
    const idx = this.students.findIndex(s => s.id === parseInt(id));
    if(idx === -1) return false;
    this.students.splice(idx,1); this.save(); return true;
  }
  getAll()    { return [...this.students]; }
  getStats()  {
    const t = this.students.length;
    const avg = t > 0 ? (this.students.reduce((a,s)=>a+s.gpa,0)/t).toFixed(2) : '0.00';
    const fc  = this.students.filter(s=>s.gpa>=4.5).length;
    const depts = [...new Set(this.students.map(s=>s.department))].length;
    return { total:t, avg, firstClass:fc, departments:depts };
  }
}

// ── TERMINAL ENGINE ──
const terminal  = document.getElementById('terminal');
const cliInput  = document.getElementById('cliInput');
const manager   = new StudentManager();

// multi-step input state
let state = 'menu'; // menu | add_fn | add_ln | ... | edit_field | delete_confirm | search_q
let buffer = {};    // temp data during multi-step flows
let history_cmds = []; let histIdx = -1;

function print(text='', cls='') {
  const d = document.createElement('div');
  d.className = 'line' + (cls ? ' '+cls : '');
  d.textContent = text;
  terminal.appendChild(d);
  terminal.scrollTop = terminal.scrollHeight;
}

function println() { print(''); }

function printBanner() {
  print('╔══════════════════════════════════════════════════════════════╗', 'green');
  print('║          STUDENT INFORMATION MANAGER  v1.0                  ║', 'green');
  print('║          Built with Java · OOP · CLI                        ║', 'dim');
  print('╚══════════════════════════════════════════════════════════════╝', 'green');
  println();
  print('  Initializing StudentManager...', 'dim');
  print(`  Loaded ${manager.getAll().length} student records from storage.`, 'dim');
  println();
}

function printMenu() {
  print('┌─────────────────────────────────┐', 'blue');
  print('│         MAIN MENU               │', 'blue');
  print('├─────────────────────────────────┤', 'blue');
  print('│  1. View all students           │', 'white');
  print('│  2. Add new student             │', 'white');
  print('│  3. Search student              │', 'white');
  print('│  4. Update student record       │', 'white');
  print('│  5. Delete student              │', 'white');
  print('│  6. View statistics             │', 'white');
  print('│  7. View student by ID          │', 'white');
  print('│  8. Export to CSV               │', 'white');
  print('│  0. Exit                        │', 'white');
  print('└─────────────────────────────────┘', 'blue');
  print('Enter choice: ', 'yellow');
}

function printDivider() {
  print('─'.repeat(64), 'dim');
}

function printStudent(s) {
  printDivider();
  print(`  ID         : #${String(s.id).padStart(3,'0')}`, 'cyan');
  print(`  Name       : ${s.getFullName()}`, 'white');
  print(`  Matric No. : ${s.matric}`, 'yellow');
  print(`  Department : ${s.department}`, 'white');
  print(`  Level      : ${s.level}`, 'white');
  print(`  GPA        : ${s.gpa.toFixed(2)} — ${s.getClass()}`, s.gpa >= 4.5 ? 'green' : s.gpa >= 3.5 ? 'blue' : s.gpa >= 2.4 ? 'yellow' : 'red');
  print(`  Gender     : ${s.gender}`, 'white');
  print(`  Email      : ${s.email}`, 'white');
  printDivider();
}

function printAllStudents() {
  const all = manager.getAll();
  if(all.length === 0){ print('  No records found.', 'red'); return; }
  println();
  print('  ID    NAME                      MATRIC               DEPT                    LVL    GPA    CLASS', 'dim');
  print('  ' + '─'.repeat(100), 'dim');
  all.forEach(s => {
    const gpaColor = s.gpa>=4.5?'green':s.gpa>=3.5?'blue':s.gpa>=2.4?'yellow':'red';
    print(`  #${String(s.id).padStart(3,'0')}  ${s.getFullName().padEnd(26)} ${s.matric.padEnd(20)} ${s.department.padEnd(23)} ${s.level.padEnd(6)} ${s.gpa.toFixed(2)}   ${s.getClass()}`, gpaColor);
  });
  print('  ' + '─'.repeat(100), 'dim');
  print(`  Total: ${all.length} student(s)`, 'dim');
}

function printStats() {
  const st = manager.getStats();
  println();
  print('  ┌──────────────────────────────────┐', 'blue');
  print('  │         STATISTICS               │', 'blue');
  print('  ├──────────────────────────────────┤', 'blue');
  print(`  │  Total Students   : ${String(st.total).padEnd(12)}│`, 'white');
  print(`  │  Average GPA      : ${String(st.avg).padEnd(12)}│`, 'cyan');
  print(`  │  First Class      : ${String(st.firstClass).padEnd(12)}│`, 'green');
  print(`  │  Departments      : ${String(st.departments).padEnd(12)}│`, 'yellow');
  print('  └──────────────────────────────────┘', 'blue');
}

// ── MENU HANDLER ──
function handleMenu(input) {
  print(`manager> ${input}`, 'prompt');
  println();
  switch(input.trim()) {
    case '1':
      print('  >> Fetching all student records...', 'dim');
      printAllStudents();
      println();
      print('  Press ENTER to return to menu.', 'dim');
      state = 'await_enter';
      break;

    case '2':
      println();
      print('  ── ADD NEW STUDENT ──────────────────', 'green');
      print('  Enter first name:', 'yellow');
      state = 'add_fn'; buffer = {};
      break;

    case '3':
      println();
      print('  ── SEARCH STUDENT ───────────────────', 'cyan');
      print('  Enter name, matric, or department:', 'yellow');
      state = 'search_q';
      break;

    case '4':
      println();
      print('  ── UPDATE STUDENT ───────────────────', 'blue');
      print('  Enter student ID to update:', 'yellow');
      state = 'update_id';
      break;

    case '5':
      println();
      print('  ── DELETE STUDENT ───────────────────', 'red');
      print('  Enter student ID to delete:', 'yellow');
      state = 'delete_id';
      break;

    case '6':
      print('  >> Calculating statistics...', 'dim');
      printStats();
      println();
      print('  Press ENTER to return to menu.', 'dim');
      state = 'await_enter';
      break;

    case '7':
      println();
      print('  ── VIEW BY ID ───────────────────────', 'cyan');
      print('  Enter student ID:', 'yellow');
      state = 'view_id';
      break;

      case '8':
  print('  >> Exporting records to CSV...', 'dim');
  exportCSV();
  println();
  print('  Press ENTER to return to menu.', 'dim');
  state = 'await_enter';
  break;

    case '0':
      println();
      print('  Saving data...', 'dim');
      print('  Goodbye! Exiting StudentInfoManager.', 'green');
      print('  (Refresh page to restart)', 'dim');
      cliInput.disabled = true;
      state = 'exited';
      break;

    default:
      print('  [ERROR] Invalid option. Please enter a number from the menu.', 'red');
      println();
      printMenu();
  }
}

// ── STATE MACHINE ──
function handleInput(raw) {
  const input = raw.trim();

  if(state === 'menu') { handleMenu(input); return; }

  if(state === 'await_enter') {
    println(); printMenu(); state = 'menu'; return;
  }

  // ── VIEW BY ID ──
  if(state === 'view_id') {
    print(`manager> ${input}`, 'prompt');
    const s = manager.findById(input);
    if(!s){ print(`  [ERROR] No student found with ID #${input}.`, 'red'); }
    else { printStudent(s); }
    println(); print('  Press ENTER to return to menu.', 'dim');
    state = 'await_enter'; return;
  }

  // ── SEARCH ──
  if(state === 'search_q') {
    print(`manager> ${input}`, 'prompt');
    const results = manager.search(input);
    println();
    if(results.length === 0) {
      print(`  No students found matching "${input}".`, 'red');
    } else {
      print(`  Found ${results.length} result(s):`, 'green');
      results.forEach(s => printStudent(s));
    }
    println(); print('  Press ENTER to return to menu.', 'dim');
    state = 'await_enter'; return;
  }

  // ── ADD STUDENT ──
  if(state === 'add_fn') {
    print(`manager> ${input}`, 'prompt');
    if(!input){ print('  [ERROR] First name cannot be empty.', 'red'); print('  Enter first name:', 'yellow'); return; }
    buffer.firstName = input;
    print('  Enter last name:', 'yellow'); state = 'add_ln'; return;
  }
  if(state === 'add_ln') {
    print(`manager> ${input}`, 'prompt');
    if(!input){ print('  [ERROR] Last name cannot be empty.', 'red'); print('  Enter last name:', 'yellow'); return; }
    buffer.lastName = input;
    print('  Enter matric number (e.g. 2023/CS/0014):', 'yellow'); state = 'add_mat'; return;
  }
  if(state === 'add_mat') {
    print(`manager> ${input}`, 'prompt');
    if(!input){ print('  [ERROR] Matric number cannot be empty.', 'red'); print('  Enter matric number:', 'yellow'); return; }
    if(manager.findByMatric(input)){ print('  [ERROR] Matric number already exists.', 'red'); print('  Enter a different matric number:', 'yellow'); return; }
    buffer.matric = input;
    print('  Enter department:', 'yellow');
    print('  e.g. Computer Science, Electrical Engineering, Law...', 'dim');
    state = 'add_dept'; return;
  }
  if(state === 'add_dept') {
    print(`manager> ${input}`, 'prompt');
    if(!input){ print('  [ERROR] Department cannot be empty.', 'red'); print('  Enter department:', 'yellow'); return; }
    buffer.department = input;
    print('  Enter level (100L / 200L / 300L / 400L / 500L):', 'yellow'); state = 'add_lvl'; return;
  }
  if(state === 'add_lvl') {
    print(`manager> ${input}`, 'prompt');
    const valid = ['100l','200l','300l','400l','500l'];
    if(!valid.includes(input.toLowerCase())){ print('  [ERROR] Invalid level. Use 100L, 200L, 300L, 400L, or 500L.', 'red'); print('  Enter level:', 'yellow'); return; }
    buffer.level = input.toUpperCase();
    print('  Enter GPA (0.00 – 5.00):', 'yellow'); state = 'add_gpa'; return;
  }
  if(state === 'add_gpa') {
    print(`manager> ${input}`, 'prompt');
    const g = parseFloat(input);
    if(isNaN(g)||g<0||g>5){ print('  [ERROR] GPA must be between 0.00 and 5.00.', 'red'); print('  Enter GPA:', 'yellow'); return; }
    buffer.gpa = g;
    print('  Enter gender (Male / Female):', 'yellow'); state = 'add_gender'; return;
  }
  if(state === 'add_gender') {
    print(`manager> ${input}`, 'prompt');
    buffer.gender = input || 'N/A';
    print('  Enter email address (or press ENTER to skip):', 'yellow'); state = 'add_email'; return;
  }
  if(state === 'add_email') {
    print(`manager> ${input}`, 'prompt');
    buffer.email = input || 'N/A';
    println();
    print('  ── CONFIRM NEW STUDENT ──────────────', 'green');
    print(`  Name       : ${buffer.firstName} ${buffer.lastName}`, 'white');
    print(`  Matric     : ${buffer.matric}`, 'white');
    print(`  Department : ${buffer.department}`, 'white');
    print(`  Level      : ${buffer.level}`, 'white');
    print(`  GPA        : ${parseFloat(buffer.gpa).toFixed(2)}`, 'white');
    print(`  Gender     : ${buffer.gender}`, 'white');
    print(`  Email      : ${buffer.email}`, 'white');
    println();
    print('  Save this record? (y/n):', 'yellow');
    state = 'add_confirm'; return;
  }
  if(state === 'add_confirm') {
    print(`manager> ${input}`, 'prompt');
    if(input.toLowerCase() === 'y' || input.toLowerCase() === 'yes') {
      const s = manager.add(buffer.firstName, buffer.lastName, buffer.matric, buffer.department, buffer.level, buffer.gpa, buffer.gender, buffer.email);
      println();
      print(`  [SUCCESS] Student added with ID #${String(s.id).padStart(3,'0')}.`, 'green');
    } else {
      print('  [CANCELLED] Record was not saved.', 'red');
    }
    buffer = {};
    println(); print('  Press ENTER to return to menu.', 'dim');
    state = 'await_enter'; return;
  }

  // ── UPDATE ──
  if(state === 'update_id') {
    print(`manager> ${input}`, 'prompt');
    const s = manager.findById(input);
    if(!s){ print(`  [ERROR] No student found with ID #${input}.`, 'red'); println(); printMenu(); state='menu'; return; }
    buffer.updateId = parseInt(input);
    println();
    printStudent(s);
    println();
    print('  Which field do you want to update?', 'yellow');
    print('  1. First Name   2. Last Name   3. Department', 'white');
    print('  4. Level        5. GPA         6. Gender     7. Email', 'white');
    state = 'update_field'; return;
  }
  if(state === 'update_field') {
    print(`manager> ${input}`, 'prompt');
    const fields = {1:'firstName',2:'lastName',3:'department',4:'level',5:'gpa',6:'gender',7:'email'};
    const labels = {1:'first name',2:'last name',3:'department',4:'level (100L–500L)',5:'GPA (0.00–5.00)',6:'gender',7:'email'};
    if(!fields[input]){ print('  [ERROR] Invalid choice.', 'red'); print('  Enter field number (1–7):', 'yellow'); return; }
    buffer.updateField = fields[input];
    print(`  Enter new ${labels[input]}:`, 'yellow');
    state = 'update_value'; return;
  }
  if(state === 'update_value') {
    print(`manager> ${input}`, 'prompt');
    if(!input){ print('  [ERROR] Value cannot be empty.', 'red'); print('  Enter new value:', 'yellow'); return; }
    if(buffer.updateField === 'gpa') {
      const g = parseFloat(input);
      if(isNaN(g)||g<0||g>5){ print('  [ERROR] GPA must be 0.00–5.00.', 'red'); print('  Enter GPA:', 'yellow'); return; }
      manager.update(buffer.updateId, {gpa: g});
    } else if(buffer.updateField === 'level') {
      if(!['100l','200l','300l','400l','500l'].includes(input.toLowerCase())){ print('  [ERROR] Invalid level.', 'red'); print('  Enter level:', 'yellow'); return; }
      manager.update(buffer.updateId, {level: input.toUpperCase()});
    } else {
      manager.update(buffer.updateId, {[buffer.updateField]: input});
    }
    println();
    print('  [SUCCESS] Record updated successfully.', 'green');
    const updated = manager.findById(buffer.updateId);
    if(updated) printStudent(updated);
    buffer = {};
    println(); print('  Press ENTER to return to menu.', 'dim');
    state = 'await_enter'; return;
  }

  // ── DELETE ──
  if(state === 'delete_id') {
    print(`manager> ${input}`, 'prompt');
    const s = manager.findById(input);
    if(!s){ print(`  [ERROR] No student found with ID #${input}.`, 'red'); println(); printMenu(); state='menu'; return; }
    buffer.deleteId = parseInt(input);
    println();
    print(`  Student: ${s.getFullName()} (${s.matric})`, 'white');
    print(`  WARNING: This action cannot be undone!`, 'red');
    print('  Are you sure you want to delete this record? (y/n):', 'yellow');
    state = 'delete_confirm'; return;
  }
  if(state === 'delete_confirm') {
    print(`manager> ${input}`, 'prompt');
    if(input.toLowerCase() === 'y' || input.toLowerCase() === 'yes') {
      manager.delete(buffer.deleteId);
      println();
      print(`  [SUCCESS] Student record #${String(buffer.deleteId).padStart(3,'0')} deleted.`, 'green');
    } else {
      print('  [CANCELLED] No records were deleted.', 'dim');
    }
    buffer = {};
    println(); print('  Press ENTER to return to menu.', 'dim');
    state = 'await_enter'; return;
  }
}

// ── INPUT EVENTS ──
cliInput.addEventListener('keydown', e => {
  if(e.key === 'Enter') {
    const val = cliInput.value;
    history_cmds.unshift(val);
    histIdx = -1;
    cliInput.value = '';
    handleInput(val);
  }
  if(e.key === 'ArrowUp') {
    histIdx = Math.min(histIdx+1, history_cmds.length-1);
    cliInput.value = history_cmds[histIdx] || '';
    e.preventDefault();
  }
  if(e.key === 'ArrowDown') {
    histIdx = Math.max(histIdx-1, -1);
    cliInput.value = histIdx === -1 ? '' : history_cmds[histIdx];
    e.preventDefault();
  }
});

// ── BOOT ──
printBanner();
printMenu();
cliInput.focus();

// EXport to excel
function exportCSV() {
  const all = manager.getAll();
  if(all.length === 0){
    print('  [ERROR] No records to export.', 'red');
    return;
  }
  const headers = ['ID','First Name','Last Name','Matric No.','Department','Level','GPA','Class','Gender','Email','Date Added'];
  const rows = all.map(s => [
    s.id,
    s.firstName,
    s.lastName,
    s.matric,
    s.department,
    s.level,
    s.gpa.toFixed(2),
    s.getClass(),
    s.gender,
    s.email,
    new Date(s.createdAt).toLocaleDateString()
  ]);
  const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], {type:'text/csv'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'students.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
  print(`  [SUCCESS] Exported ${all.length} record(s) to students.csv`, 'green');
}