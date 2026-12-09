"use strict";

/* رحلة البكالوريا - واجهة أولية قابلة للربط بالسيرفر لاحقًا */

const APP = {
  name: "رحلة البكالوريا",
  slogan: "رحلتك نحو التفوق تبدأ من هنا",
  ownerEmail: "owner@rehlat-albaccalaurea.local",
  ownerName: "مالك المنصة"
};

const subjects = [
  { id: 1, name: "اللغة العربية", icon: "📖", grade: "كل الصفوف", description: "النحو والبلاغة والأدب والقراءة" },
  { id: 2, name: "اللغة الإنجليزية", icon: "🌍", grade: "كل الصفوف", description: "شرح الوحدات والتدريبات والامتحانات" },
  { id: 3, name: "التاريخ", icon: "🏛️", grade: "ثانية بكالوريا", description: "شرح الدروس وتحليل الأحداث التاريخية" },
  { id: 4, name: "الجغرافيا", icon: "🌐", grade: "المسار المناسب", description: "المفاهيم والخرائط والتطبيقات" },
  { id: 5, name: "الرياضيات", icon: "📐", grade: "حسب المسار", description: "شرح القوانين والمسائل والتدريبات" },
  { id: 6, name: "الفيزياء", icon: "⚛️", grade: "حسب المسار", description: "شرح المفاهيم والمسائل" },
  { id: 7, name: "الكيمياء", icon: "🧪", grade: "حسب المسار", description: "شرح الدروس والتفاعلات والتطبيقات" },
  { id: 8, name: "الأحياء", icon: "🧬", grade: "حسب المسار", description: "شرح المفاهيم والرسومات العلمية" }
];

const demoLessons = [
  { id: 1, title: "مقدمة الدرس الأول", duration: "20 دقيقة", video: "", pdf: "" },
  { id: 2, title: "شرح المفاهيم الأساسية", duration: "35 دقيقة", video: "", pdf: "" },
  { id: 3, title: "تدريبات وتطبيقات", duration: "25 دقيقة", video: "", pdf: "" }
];

let state = {
  user: null,
  page: "welcome",
  grade: "",
  track: "",
  subject: null,
  lesson: null,
  sidebarOpen: false,
  students: [],
  admins: [],
  announcements: []
};

const app = document.getElementById("app");

function readStore(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { toast("تعذر حفظ البيانات على هذا الجهاز"); }
}
function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove("show"), 2600);
}
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
  }[c]));
}
function currentUser() {
  return state.user;
}
function isOwner() {
  return !!state.user && state.user.role === "OWNER";
}
function isAdmin() {
  return !!state.user && state.user.role === "ADMIN";
}
function hasPermission(permission) {
  if (isOwner()) return true;
  if (!isAdmin()) return false;
  return Array.isArray(state.user.permissions) &&
    state.user.permissions.includes(permission);
}
function setPage(page) {
  state.page = page;
  state.sidebarOpen = false;
  render();
  window.scrollTo(0, 0);
}
function logout() {
  state.user = null;
  state.page = "welcome";
  render();
}
function loadData() {
  state.students = readStore("rb_students", []);
  state.admins = readStore("rb_admins", []);
  state.announcements = readStore("rb_announcements", []);
}
function saveData() {
  writeStore("rb_students", state.students);
  writeStore("rb_admins", state.admins);
  writeStore("rb_announcements", state.announcements);
}

function brand() {
  return `<div class="brand">
    <div class="brand-mark">ر</div>
    <div><div class="brand-name">رحلة البكالوريا</div>
    <div class="brand-sub">رحلتك نحو التفوق تبدأ من هنا</div></div>
  </div>`;
}
function header() {
  return `<header class="topbar">
    <div style="display:flex;align-items:center;gap:12px">
      <button class="icon-btn mobile-menu" onclick="toggleSidebar()">☰</button>
      ${brand()}
    </div>
    <div class="top-actions">
      ${state.user ? `<span class="user-chip">${escapeHTML(state.user.name)} · ${roleName(state.user.role)}</span>
      <button class="icon-btn" title="الملف الشخصي" onclick="setPage('profile')">👤</button>` : ""}
      <button class="icon-btn" title="الإشعارات" onclick="setPage('notifications')">♢</button>
    </div>
  </header>`;
}
function roleName(role) {
  return role === "OWNER" ? "المالك" : role === "ADMIN" ? "مشرف" : "طالب";
}
function navItem(page, icon, label) {
  return `<button class="nav-btn ${state.page === page ? "active" : ""}" onclick="setPage('${page}')">
    <span class="nav-icon">${icon}</span>${label}</button>`;
}
function sidebar() {
  if (!state.user) return "";
  return `<aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
    <div class="side-label">القائمة الرئيسية</div>
    ${navItem("home","⌂","الرئيسية")}
    ${navItem("subjects","▤","المواد الدراسية")}
    ${navItem("exams","✎","الامتحانات")}
    ${navItem("library","▣","المكتبة")}
    ${navItem("progress","▥","تقدمي الدراسي")}
    ${navItem("community","◎","مجتمع الطلاب")}
    ${navItem("notifications","♢","الإشعارات")}
    <div class="side-label">حسابي</div>
    ${navItem("profile","♙","الملف الشخصي")}
    ${navItem("settings","⚙","الإعدادات")}
    ${(isOwner() || isAdmin()) ? `<div class="side-label">الإدارة</div>
      ${navItem("admin","♛","لوحة الإدارة")}` : ""}
    <button class="nav-btn" onclick="logout()"><span class="nav-icon">⇥</span>تسجيل الخروج</button>
    <div class="notice" style="margin-top:20px">منصة رحلة البكالوريا<br>نسخة تجريبية قيد التطوير</div>
  </aside>`;
}
function shell(content) {
  return `${header()}<div class="layout">${sidebar()}<main class="main">${content}
    <div class="footer">© ${new Date().getFullYear()} رحلة البكالوريا — جميع الحقوق محفوظة</div>
  </main></div>`;
}

function welcomePage() {
  return `<div class="form-wrap" style="text-align:center;margin-top:7vh">
    <div class="brand-mark" style="margin:auto;width:85px;height:85px;font-size:48px">ر</div>
    <h2 style="margin-top:17px">رحلة البكالوريا</h2>
    <p>${APP.slogan}</p>
    <div class="hero" style="text-align:right;margin:25px 0;padding:22px">
      <h1>مستقبلك يبدأ بخطوة</h1>
      <p>بيئة تعليمية تجمع الشرح والمراجعة والتدريب ومتابعة مستواك الدراسي في مكان واحد.</p>
    </div>
    <button class="btn" onclick="setPage('login')">ابدأ رحلتك الآن</button>
    <button class="btn btn-outline" style="width:100%;margin-top:10px" onclick="setPage('register')">إنشاء حساب طالب</button>
    <div class="form-foot">منصة تعليمية مصرية لجميع طلاب الثانوية</div>
  </div>`;
}
function loginPage() {
  return `<div class="form-wrap">
    <h2>تسجيل الدخول</h2><p>أهلاً بعودتك إلى رحلة البكالوريا</p>
    <form onsubmit="login(event)">
      <div class="field"><label>البريد الإلكتروني</label><input id="loginEmail" type="email" required placeholder="name@example.com"></div>
      <div class="field"><label>كلمة المرور</label><input id="loginPassword" type="password" required placeholder="كلمة المرور"></div>
      <button class="btn" type="submit">دخول</button>
    </form>
    <div class="form-foot">ليس لديك حساب؟ <button onclick="setPage('register')">أنشئ حسابًا</button></div>
    <div class="notice" style="margin-top:18px">الدخول الحقيقي وربط الحسابات سيتم تفعيله بعد إعداد السيرفر. استخدم تجربة الواجهة أدناه حاليًا.</div>
    <button class="btn btn-outline" style="width:100%;margin-top:12px" onclick="demoLogin('OWNER')">معاينة لوحة المالك</button>
    <button class="btn btn-outline" style="width:100%;margin-top:8px" onclick="demoLogin('STUDENT')">معاينة المنصة كطالب</button>
  </div>`;
}
function registerPage() {
  return `<div class="form-wrap">
    <h2>إنشاء حساب طالب</h2><p>ابدأ رحلتك التعليمية الآن</p>
    <form onsubmit="registerStudent(event)">
      <div class="field"><label>الاسم بالكامل</label><input id="regName" required maxlength="70"></div>
      <div class="field"><label>البريد الإلكتروني</label><input id="regEmail" type="email" required></div>
      <div class="field"><label>الصف الدراسي</label>
        <select id="regGrade" required>
          <option value="">اختر الصف</option>
          <option>أولى ثانوي</option><option>ثانية بكالوريا</option><option>ثالثة ثانوي</option>
        </select>
      </div>
      <div class="field"><label>المسار أو الشعبة</label>
        <select id="regTrack">
          <option value="">لم أحدد بعد</option>
          <option>مسار عام</option><option>علمي علوم</option><option>علمي رياضة</option>
          <option>أدبي</option><option>مسار آخر</option>
        </select>
      </div>
      <div class="field"><label>كلمة المرور</label><input id="regPassword" type="password" minlength="6" required></div>
      <button class="btn" type="submit">إنشاء الحساب</button>
    </form>
    <div class="form-foot">لديك حساب؟ <button onclick="setPage('login')">تسجيل الدخول</button></div>
  </div>`;
}

function login(event) {
  event.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const pass = document.getElementById("loginPassword").value;
  const student = state.students.find(s => s.email === email && s.demoPassword === pass);
  const admin = state.admins.find(a => a.email === email && a.demoPassword === pass && a.active);
  if (student) {
    state.user = { ...student, role: "STUDENT" };
  } else if (admin) {
    state.user = { ...admin, role: "ADMIN" };
  } else {
    toast("بيانات الدخول غير صحيحة أو الحساب غير موجود");
    return;
  }
  setPage("home");
}
function registerStudent(event) {
  event.preventDefault();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  if (state.students.some(s => s.email === email)) return toast("هذا البريد مسجل بالفعل");
  const student = {
    id: "STU-" + Date.now(),
    name: document.getElementById("regName").value.trim(),
    email,
    grade: document.getElementById("regGrade").value,
    track: document.getElementById("regTrack").value,
    demoPassword: document.getElementById("regPassword").value,
    createdAt: new Date().toISOString()
  };
  state.students.push(student);
  saveData();
  state.user = { ...student, role: "STUDENT" };
  setPage("choose");
}
function demoLogin(role) {
  state.user = role === "OWNER" ? {
    id: "OWNER-PRIMARY", name: APP.ownerName, email: APP.ownerEmail, role: "OWNER",
    grade: "", track: ""
  } : {
    id: "DEMO-STUDENT", name: "طالب تجريبي", email: "student@example.local",
    role: "STUDENT", grade: "ثانية بكالوريا", track: "مسار عام"
  };
  setPage(role === "OWNER" ? "admin" : "home");
}

function homePage() {
  const u = state.user;
  return `<div class="hero">
    <span class="pill">أهلاً بك في رحلتك التعليمية</span>
    <h1>مرحبًا ${escapeHTML(u.name)} 👋</h1>
    <p>خطوة جديدة نحو التفوق. تابع دروسك، اختبر مستواك، واجعل كل يوم فرصة للتقدم.</p>
    <button class="btn" onclick="setPage('subjects')">استكشف المواد الدراسية ←</button>
  </div>
  <div class="stats-grid">
    <div class="stat-card"><div class="stat-icon">📚</div><strong>${subjects.length}</strong><span>مواد في المنصة</span></div>
    <div class="stat-card"><div class="stat-icon">✍️</div><strong>0</strong><span>امتحانات مكتملة</span></div>
    <div class="stat-card"><div class="stat-icon">⏱️</div><strong>0%</strong><span>نسبة التقدم</span></div>
    <div class="stat-card"><div class="stat-icon">🏆</div><strong>—</strong><span>مستواك الحالي</span></div>
  </div>
  <div class="section-title"><h2>المواد الدراسية</h2><button class="btn btn-outline btn-small" onclick="setPage('subjects')">عرض الكل</button></div>
  <div class="cards-grid">${subjects.slice(0,3).map(subjectCard).join("")}</div>
  <div class="section-title"><h2>إعلانات المنصة</h2></div>
  ${announcementList()}`;
}
function subjectCard(s) {
  return `<article class="card">
    <div class="card-icon">${s.icon}</div><h3>${escapeHTML(s.name)}</h3>
    <p>${escapeHTML(s.description)}</p>
    <div class="card-bottom"><span class="pill">${escapeHTML(s.grade)}</span>
      <button class="btn btn-small" onclick="openSubject(${s.id})">دخول المادة</button></div>
  </article>`;
}
function subjectsPage() {
  return `<div class="page-heading"><div><h1>المواد الدراسية</h1><p>اختر المادة للانتقال إلى الوحدات والدروس</p></div></div>
    <div class="toolbar"><input class="search-input" id="subjectSearch" placeholder="ابحث عن مادة..." oninput="filterSubjects(this.value)"></div>
    <div class="cards-grid" id="subjectCards">${subjects.map(subjectCard).join("")}</div>`;
}
function filterSubjects(q) {
  const filtered = subjects.filter(s => s.name.includes(q) || s.description.includes(q));
  document.getElementById("subjectCards").innerHTML = filtered.length
    ? filtered.map(subjectCard).join("") : `<div class="empty">لا توجد مواد مطابقة لبحثك</div>`;
}
function openSubject(id) {
  state.subject = subjects.find(s => s.id === id);
  setPage("subject");
}
function subjectPage() {
  const s = state.subject;
  if (!s) return subjectsPage();
  return `<div class="page-heading"><div><h1>${s.icon} ${escapeHTML(s.name)}</h1><p>${escapeHTML(s.description)}</p></div>
    <button class="btn btn-outline btn-small" onclick="setPage('subjects')">رجوع للمواد</button></div>
    <div class="section-title"><h2>الوحدات الدراسية</h2><span class="pill">محتوى تجريبي</span></div>
    <div class="section-card">
      <div class="lesson-row"><div><h3>الوحدة الأولى</h3><p>محتوى الوحدة ودروسها</p></div><button class="btn btn-small" onclick="openUnit(1)">عرض الدروس</button></div>
      <div class="lesson-row"><div><h3>الوحدة الثانية</h3><p>محتوى الوحدة ودروسها</p></div><button class="btn btn-small" onclick="openUnit(2)">عرض الدروس</button></div>
      <div class="lesson-row"><div><h3>الوحدة الثالثة</h3><p>محتوى الوحدة ودروسها</p></div><button class="btn btn-small" onclick="openUnit(3)">عرض الدروس</button></div>
    </div>`;
}
function openUnit(unit) {
  state.unit = unit;
  setPage("unit");
}
function unitPage() {
  return `<div class="page-heading"><div><h1>الوحدة ${state.unit}</h1><p>${escapeHTML(state.subject?.name || "المادة")}</p></div></div>
    <div class="section-card"><h2 class="gold">دروس الوحدة</h2>
      ${demoLessons.map(l => `<div class="lesson-row">
        <div><h3>${escapeHTML(l.title)}</h3><p>${l.duration}</p></div>
        <button class="btn btn-small" onclick="openLesson(${l.id})">ابدأ الدرس</button>
      </div>`).join("")}
    </div>`;
}
function openLesson(id) {
  state.lesson = demoLessons.find(l => l.id === id);
  setPage("lesson");
}
function lessonPage() {
  const l = state.lesson;
  if (!l) return unitPage();
  return `<div class="page-heading"><div><h1>${escapeHTML(l.title)}</h1><p>${escapeHTML(state.subject?.name || "المادة")} · ${l.duration}</p></div></div>
    <div class="section-card">
      <h2 class="gold">فيديو الشرح</h2>
      <div class="video-box"><div class="empty">سيظهر فيديو YouTube هنا بعد إضافة رابطه من لوحة الإدارة</div></div>
      <div class="section-title"><h2>ملخص الدرس</h2></div>
      <div class="notice">سيتم إضافة محتوى الشرح والملخصات والملفات عند تجهيز إدارة المحتوى وربط قاعدة البيانات.</div>
      <div class="toolbar"><button class="btn" onclick="setPage('exams')">تدرب على أسئلة الدرس</button>
      <button class="btn btn-outline" onclick="setPage('unit')">العودة للدروس</button></div>
    </div>`;
}

function examsPage() {
  return `<div class="page-heading"><div><h1>الامتحانات وبنك الأسئلة</h1><p>تدرب واختبر مستواك الدراسي</p></div></div>
    <div class="cards-grid">
      ${[
        ["📝","اختبارات قصيرة","تدريبات سريعة على أجزاء الدروس"],
        ["📋","امتحانات الوحدات","اختبر فهمك لكل وحدة دراسية"],
        ["🏆","امتحانات شاملة","تدريب شامل على المنهج"]
      ].map((x,i)=>`<div class="card"><div class="card-icon">${x[0]}</div><h3>${x[1]}</h3><p>${x[2]}</p>
        <div class="card-bottom"><span class="pill">قريبًا</span><button class="btn btn-small" onclick="toast('سيتم تفعيل الامتحانات بعد ربط قاعدة البيانات')">دخول</button></div></div>`).join("")}
    </div>
    <div class="notice" style="margin-top:18px">سيتم حفظ الإجابات والنتائج ودرجات الطلاب على السيرفر بعد تفعيله.</div>`;
}
function libraryPage() {
  return `<div class="page-heading"><div><h1>المكتبة التعليمية</h1><p>ملخصات ومذكرات وملفات تعليمية</p></div></div>
    <div class="empty"><div style="font-size:35px">📚</div><h3>مكتبتك التعليمية قيد التجهيز</h3>
    <p>ستظهر هنا ملفات PDF والملخصات والكتب التي يضيفها المالك أو المشرف المصرح له.</p></div>`;
}
function progressPage() {
  return `<div class="page-heading"><div><h1>تقدمي الدراسي</h1><p>تابع إنجازك وتطور مستواك</p></div></div>
    <div class="stats-grid">
      <div class="stat-card"><strong>0</strong><span>دروس مكتملة</span></div>
      <div class="stat-card"><strong>0</strong><span>ساعات تعلم</span></div>
      <div class="stat-card"><strong>0%</strong><span>إنجاز المنهج</span></div>
      <div class="stat-card"><strong>—</strong><span>متوسط الدرجات</span></div>
    </div><div class="section-card" style="margin-top:18px"><h3>خطة تقدمك</h3><div class="progress"><span style="width:0%"></span></div><p class="muted">ابدأ أول درس ليظهر تقدمك هنا.</p></div>`;
}
function communityPage() {
  return `<div class="page-heading"><div><h1>مجتمع الطلاب</h1><p>مساحة تعليمية للتعاون وتبادل المعرفة</p></div></div>
    <div class="notice">سيتم تفعيل المنشورات والتعليقات والمحادثات والغرف الصوتية بعد إعداد السيرفر ونظام الإشراف والبلاغات.</div>
    <div class="empty" style="margin-top:18px"><div style="font-size:35px">◎</div><h3>المجتمع قيد التجهيز</h3><p>قريبًا ستتمكن من المشاركة والتفاعل مع زملائك.</p></div>`;
}
function announcementList() {
  if (!state.announcements.length) return `<div class="empty">لا توجد إعلانات حاليًا.</div>`;
  return state.announcements.map(a => `<div class="lesson-row"><div><h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.body)}</p></div><span class="pill">${escapeHTML(a.date)}</span></div>`).join("");
}
function notificationsPage() {
  return `<div class="page-heading"><div><h1>الإشعارات</h1><p>آخر أخبار وتنبيهات المنصة</p></div></div>${announcementList()}`;
}
function profilePage() {
  const u = state.user;
  return `<div class="page-heading"><div><h1>الملف الشخصي</h1><p>بيانات حسابك على المنصة</p></div></div>
    <div class="section-card">
      <div class="brand-mark" style="margin-bottom:15px">♙</div>
      <h2 class="gold">${escapeHTML(u.name)}</h2>
      <p class="muted">${escapeHTML(u.email || "")}</p>
      <div class="lesson-row"><span>نوع الحساب</span><strong>${roleName(u.role)}</strong></div>
      <div class="lesson-row"><span>الصف الدراسي</span><strong>${escapeHTML(u.grade || "—")}</strong></div>
      <div class="lesson-row"><span>المسار</span><strong>${escapeHTML(u.track || "—")}</strong></div>
      <button class="btn btn-outline" onclick="toast('تعديل الملف الشخصي سيتم تفعيله مع السيرفر')">تعديل البيانات</button>
    </div>`;
}
function settingsPage() {
  return `<div class="page-heading"><div><h1>الإعدادات</h1><p>إعدادات المنصة والحساب</p></div></div>
    <div class="section-card">
      <div class="lesson-row"><div><h3>اللغة</h3><p>اللغة العربية</p></div><span class="pill">مفعلة</span></div>
      <div class="lesson-row"><div><h3>اتجاه العرض</h3><p>من اليمين إلى اليسار</p></div><span class="pill">RTL</span></div>
      <div class="lesson-row"><div><h3>حالة الاتصال</h3><p>واجهة محلية غير مرتبطة بسيرفر</p></div><span class="pill">تجريبية</span></div>
    </div>`;
}

/* إدارة المنصة والصلاحيات */
const permissionList = [
  ["content_view","عرض المحتوى"],
  ["content_add","إضافة الدروس والمواد"],
  ["content_edit","تعديل المحتوى"],
  ["content_delete","حذف المحتوى"],
  ["exam_manage","إدارة الامتحانات والأسئلة"],
  ["student_view","عرض بيانات الطلاب"],
  ["student_manage","إدارة حسابات الطلاب"],
  ["student_ban","حظر الطلاب"],
  ["community_manage","إدارة المجتمع والبلاغات"],
  ["announcement_manage","إدارة الإعلانات"]
];
function adminPage() {
  if (!isOwner() && !isAdmin()) return `<div class="empty">ليس لديك صلاحية الوصول.</div>`;
  return `<div class="page-heading"><div><h1>${isOwner() ? "لوحة المالك" : "لوحة المشرف"}</h1>
    <p>${isOwner() ? "أنت المالك الوحيد وصاحب القرار النهائي في المنصة." : "الأدوات المتاحة لك حسب الصلاحيات التي منحها المالك."}</p></div>
    <span class="pill">${isOwner() ? "OWNER" : "ADMIN"}</span></div>
    <div class="stats-grid">
      <div class="stat-card"><strong>${state.students.length}</strong><span>حسابات طلاب محلية</span></div>
      <div class="stat-card"><strong>${state.admins.length}</strong><span>مشرفون تجريبيون</span></div>
      <div class="stat-card"><strong>${subjects.length}</strong><span>مواد معرفة بالواجهة</span></div>
      <div class="stat-card"><strong>1</strong><span>مالك المنصة</span></div>
    </div>
    ${isOwner() ? ownerTools() : adminTools()}
  `;
}
function ownerTools() {
  return `<div class="section-title"><h2>إدارة المنصة</h2></div>
    <div class="cards-grid">
      <div class="card"><div class="card-icon">♛</div><h3>إدارة المشرفين</h3><p>إنشاء مشرف وتحديد صلاحياته وإيقافه.</p><div class="card-bottom"><button class="btn btn-small" onclick="setPage('admins')">فتح الإدارة</button></div></div>
      <div class="card"><div class="card-icon">👥</div><h3>إدارة الطلاب</h3><p>عرض الحسابات المسجلة على هذا الجهاز التجريبي.</p><div class="card-bottom"><button class="btn btn-small" onclick="setPage('manageStudents')">عرض الطلاب</button></div></div>
      <div class="card"><div class="card-icon">📢</div><h3>إعلانات المنصة</h3><p>نشر إعلان تجريبي يظهر في الرئيسية.</p><div class="card-bottom"><button class="btn btn-small" onclick="setPage('manageAnnouncements')">إدارة الإعلانات</button></div></div>
      <div class="card"><div class="card-icon">📚</div><h3>إدارة المحتوى</h3><p>تجهيز واجهة المواد والوحدات والدروس.</p><div class="card-bottom"><button class="btn btn-small" onclick="toast('سيتم ربط إدارة المحتوى بقاعدة البيانات')">قريبًا</button></div></div>
    </div>
    <div class="notice" style="margin-top:20px">قاعدة الملكية: يوجد مالك واحد فقط. لا يمكن إنشاء مالك آخر من لوحة التحكم. صلاحيات هذه النسخة محلية للتجربة وليست حماية فعلية.</div>`;
}
function adminTools() {
  const actions = [
    ["content_add","إضافة محتوى"],["content_edit","تعديل محتوى"],
    ["content_delete","حذف محتوى"],["exam_manage","إدارة الامتحانات"],
    ["student_view","عرض الطلاب"],["student_manage","إدارة الطلاب"],
    ["student_ban","حظر الطلاب"],["community_manage","إدارة المجتمع"],
    ["announcement_manage","إدارة الإعلانات"]
  ];
  return `<div class="section-title"><h2>الأدوات المتاحة لك</h2></div>
    <div class="cards-grid">${actions.filter(a=>hasPermission(a[0])).map(a=>`<div class="card"><h3>${a[1]}</h3><p>مسموح لك بهذه الصلاحية حسب إعدادات المالك.</p></div>`).join("") || `<div class="empty">لم يمنحك المالك صلاحيات إدارية بعد.</div>`}</div>`;
}
function adminsPage() {
  if (!isOwner()) return `<div class="empty">هذه الصفحة للمالك فقط.</div>`;
  return `<div class="page-heading"><div><h1>إدارة المشرفين</h1><p>أنت وحدك من ينشئ المشرفين ويحدد صلاحياتهم</p></div></div>
    <div class="section-card">
      <h2 class="gold">إضافة مشرف جديد</h2>
      <form onsubmit="createAdmin(event)">
        <div class="field"><label>اسم المشرف</label><input id="adminName" required></div>
        <div class="field"><label>البريد الإلكتروني</label><input id="adminEmail" type="email" required></div>
        <div class="field"><label>كلمة مرور تجريبية</label><input id="adminPass" type="password" minlength="6" required></div>
        <h3>الصلاحيات</h3>
        <div class="cards-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">
          ${permissionList.map(p=>`<label class="lesson-row" style="justify-content:flex-start"><input type="checkbox" name="adminPerm" value="${p[0]}"> ${p[1]}</label>`).join("")}
        </div>
        <button class="btn" type="submit">إنشاء المشرف</button>
      </form>
    </div>
    <div class="section-title"><h2>المشرفون الحاليون (${state.admins.length})</h2></div>
    ${state.admins.length ? state.admins.map(a=>`<div class="lesson-row">
      <div><h3>${escapeHTML(a.name)}</h3><p>${escapeHTML(a.email)} · ${a.active ? "نشط" : "موقوف"}</p>
      <p>${(a.permissions||[]).length} صلاحية</p></div>
      <button class="btn btn-small ${a.active ? "btn-danger" : "btn-outline"}" onclick="toggleAdmin('${a.id}')">${a.active ? "إيقاف" : "تفعيل"}</button>
    </div>`).join("") : `<div class="empty">لم تتم إضافة مشرفين بعد.</div>`}`;
}
function createAdmin(event) {
  event.preventDefault();
  if (!isOwner()) return toast("المالك فقط يستطيع إنشاء المشرفين");
  const email = document.getElementById("adminEmail").value.trim().toLowerCase();
  if (email === APP.ownerEmail || state.admins.some(a=>a.email===email) || state.students.some(s=>s.email===email))
    return toast("البريد الإلكتروني مستخدم بالفعل");
  const permissions = [...document.querySelectorAll('input[name="adminPerm"]:checked')].map(x=>x.value);
  state.admins.push({
    id: "ADM-"+Date.now(),
    name: document.getElementById("adminName").value.trim(),
    email,
    demoPassword: document.getElementById("adminPass").value,
    permissions, active: true
  });
  saveData();
  toast("تم إنشاء مشرف تجريبي محليًا");
  setPage("admins");
}
function toggleAdmin(id) {
  if (!isOwner()) return toast("هذه العملية للمالك فقط");
  const admin = state.admins.find(a=>a.id===id);
  if (!admin) return;
  admin.active = !admin.active;
  saveData();
  setPage("admins");
}
function manageStudentsPage() {
  if (!isOwner() && !hasPermission("student_view")) return `<div class="empty">ليس لديك صلاحية عرض الطلاب.</div>`;
  return `<div class="page-heading"><div><h1>إدارة الطلاب</h1><p>الحسابات التجريبية المسجلة على هذا الجهاز</p></div></div>
    ${state.students.length ? `<div class="table-wrap"><table><thead><tr><th>الاسم</th><th>البريد</th><th>الصف</th><th>المسار</th></tr></thead><tbody>
    ${state.students.map(s=>`<tr><td>${escapeHTML(s.name)}</td><td>${escapeHTML(s.email)}</td><td>${escapeHTML(s.grade)}</td><td>${escapeHTML(s.track)}</td></tr>`).join("")}
    </tbody></table></div>` : `<div class="empty">لا يوجد طلاب مسجلون حتى الآن.</div>`}`;
}
function manageAnnouncementsPage() {
  if (!isOwner() && !hasPermission("announcement_manage")) return `<div class="empty">ليس لديك صلاحية إدارة الإعلانات.</div>`;
  return `<div class="page-heading"><div><h1>إدارة الإعلانات</h1><p>إضافة تنبيه يظهر للطلاب</p></div></div>
    <div class="section-card"><form onsubmit="addAnnouncement(event)">
      <div class="field"><label>عنوان الإعلان</label><input id="announcementTitle" required></div>
      <div class="field"><label>نص الإعلان</label><textarea id="announcementBody" required></textarea></div>
      <button class="btn">نشر الإعلان</button>
    </form></div>
    <div class="section-title"><h2>الإعلانات الحالية</h2></div>${announcementList()}`;
}
function addAnnouncement(event) {
  event.preventDefault();
  if (!isOwner() && !hasPermission("announcement_manage")) return toast("ليس لديك صلاحية");
  state.announcements.unshift({
    title: document.getElementById("announcementTitle").value.trim(),
    body: document.getElementById("announcementBody").value.trim(),
    date: new Date().toLocaleDateString("ar-EG")
  });
  saveData();
  toast("تم نشر الإعلان محليًا");
  setPage("manageAnnouncements");
}

function choosePage() {
  return `<div class="form-wrap"><h2>حدد مسارك الدراسي</h2><p>يمكنك تغيير اختيارك لاحقًا من الملف الشخصي</p>
    <div class="field"><label>الصف الدراسي</label><select id="chooseGrade">
      <option>أولى ثانوي</option><option>ثانية بكالوريا</option><option>ثالثة ثانوي</option>
    </select></div>
    <div class="field"><label>المسار أو الشعبة</label><select id="chooseTrack">
      <option>مسار عام</option><option>علمي علوم</option><option>علمي رياضة</option><option>أدبي</option>
    </select></div>
    <button class="btn" onclick="saveTrack()">حفظ ومتابعة</button></div>`;
}
function saveTrack() {
  state.user.grade = document.getElementById("chooseGrade").value;
  state.user.track = document.getElementById("chooseTrack").value;
  const s = state.students.find(x=>x.id===state.user.id);
  if (s) { s.grade=state.user.grade; s.track=state.user.track; saveData(); }
  setPage("home");
}

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  const side = document.querySelector(".sidebar");
  if (side) side.classList.toggle("open", state.sidebarOpen);
}

function render() {
  if (!app) return;
  if (!state.user) {
    if (state.page === "welcome") app.innerHTML = welcomePage();
    else if (state.page === "register") app.innerHTML = registerPage();
    else app.innerHTML = loginPage();
    return;
  }

  const pages = {
    home: homePage,
    subjects: subjectsPage,
    subject: subjectPage,
    unit: unitPage,
    lesson: lessonPage,
    exams: examsPage,
    library: libraryPage,
    progress: progressPage,
    community: communityPage,
    notifications: notificationsPage,
    profile: profilePage,
    settings: settingsPage,
    admin: adminPage,
    admins: adminsPage,
    manageStudents: manageStudentsPage,
    manageAnnouncements: manageAnnouncementsPage,
    choose: choosePage
  };
  const pageFunction = pages[state.page] || homePage;
  app.innerHTML = shell(pageFunction());
}

loadData();
render();
