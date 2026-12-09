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
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    toast("تعذر حفظ البيانات على هذا الجهاز");
  }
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
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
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
  const ownerOnlyPages = ["admins", "manageStudents"];

  if (ownerOnlyPages.includes(page) && !isOwner()) {
    toast("هذه الإدارة متاحة للمالك فقط");
    return;
  }

  if (
    page === "manageAnnouncements" &&
    !isOwner() &&
    !hasPermission("announcement_manage")
  ) {
    toast("ليس لديك صلاحية إدارة الإعلانات");
    return;
  }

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
    <div>
      <div class="brand-name">رحلة البكالوريا</div>
      <div class="brand-sub">رحلتك نحو التفوق تبدأ من هنا</div>
    </div>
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
  return role === "OWNER" ? "المالك" :
    role === "ADMIN" ? "مشرف" : "طالب";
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
    ${isOwner() ? `<div class="side-label">إدارة المالك</div>
      ${navItem("admin","♛","إدارة المنصة")}` :
      isAdmin() ? `<div class="side-label">الإدارة</div>
      ${navItem("admin","⚙","لوحة المشرف")}` : ""}
    <button class="nav-btn" onclick="logout()">
      <span class="nav-icon">⇥</span>تسجيل الخروج
    </button>
    <div class="notice" style="margin-top:20px">
      منصة رحلة البكالوريا<br>نسخة تجريبية قيد التطوير
    </div>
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
    <h2>تسجيل الدخول</h2>
    <p>أهلاً بعودتك إلى رحلة البكالوريا</p>
    <form onsubmit="login(event)">
      <div class="field">
        <label>البريد الإلكتروني</label>
        <input id="loginEmail" type="email" required placeholder="name@example.com">
      </div>
      <div class="field">
        <label>كلمة المرور</label>
        <input id="loginPassword" type="password" required placeholder="كلمة المرور">
      </div>
      <button class="btn" type="submit">دخول</button>
    </form>
    <div class="form-foot">
      ليس لديك حساب؟
      <button onclick="setPage('register')">أنشئ حسابًا</button>
    </div>
    <button class="btn btn-outline" style="width:100%;margin-top:12px" onclick="demoLogin('STUDENT')">معاينة المنصة كطالب</button>
  </div>`;
}

function registerPage() {
  return `<div class="form-wrap">
    <h2>إنشاء حساب طالب</h2>
    <p>ابدأ رحلتك التعليمية الآن</p>
    <form onsubmit="registerStudent(event)">

        <div class="field"><label>الاسم الكامل</label><input id="regName" required></div>
    <div class="field"><label>البريد الإلكتروني</label><input id="regEmail" type="email" required></div>
    <div class="field"><label>كلمة المرور</label><input id="regPassword" type="password" minlength="6" required></div>
    <div class="field"><label>الصف الدراسي</label>
      <select id="regGrade" required>
        <option value="">اختر الصف</option>
        <option>أولى بكالوريا</option>
        <option>تانية بكالوريا</option>
        <option>تالتة ثانوي</option>
      </select>
    </div>
    <button class="btn" type="submit">إنشاء الحساب</button>
    </form>
    <div class="form-foot"><button onclick="setPage('login')">العودة لتسجيل الدخول</button></div>
  </div>`;
}

function login(event) {
  event.preventDefault();
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const password = document.getElementById("loginPassword").value;

  const student = state.students.find(s => s.email === email && s.password === password);
  const admin = state.admins.find(a => a.email === email && a.password === password);

  if (student) {
    state.user = { ...student, role: "STUDENT" };
  } else if (admin) {
    state.user = { ...admin, role: "ADMIN" };
  } else {
    toast("بيانات الدخول غير صحيحة");
    return;
  }

  state.page = "home";
  render();
}

function demoLogin(role) {
  if (role === "OWNER") {
    toast("تسجيل المالك التجريبي غير متاح");
    return;
  }

  state.user = {
    id: "DEMO-STUDENT",
    name: "طالب تجريبي",
    email: "student@example.com",
    role: "STUDENT",
    permissions: []
  };
  state.page = "home";
  render();
}

function registerStudent(event) {
  event.preventDefault();

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const password = document.getElementById("regPassword").value;
  const grade = document.getElementById("regGrade").value;

  if (state.students.some(s => s.email === email)) {
    toast("البريد الإلكتروني مسجل بالفعل");
    return;
  }

  const student = {
    id: "ST-" + Date.now(),
    name,
    email,
    password,
    grade,
    role: "STUDENT",
    permissions: [],
    createdAt: new Date().toISOString()
  };

  state.students.push(student);
  saveData();
  state.user = { ...student };
  state.page = "home";
  render();
}

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  render();
}

function homePage() {
  const name = escapeHTML(state.user?.name || "طالب");
  return `<section class="hero">
    <h1>أهلاً ${name} 👋</h1>
    <p>أهلاً بك في رحلتك نحو التفوق. اختر وجهتك التعليمية وابدأ.</p>
    <div class="hero-actions">
      <button class="btn" onclick="setPage('subjects')">ابدأ المذاكرة</button>
      <button class="btn btn-outline" onclick="setPage('exams')">اختبر مستواك</button>
    </div>
  </section>
  <div class="section-title"><h2>رحلتك الدراسية</h2></div>
  <div class="stats-grid">
    <div class="stat-card"><span>📚</span><h3>المواد</h3><strong>${subjects.length}</strong></div>
    <div class="stat-card"><span>📝</span><h3>الامتحانات</h3><strong>0</strong></div>
    <div class="stat-card"><span>🎯</span><h3>التقدم</h3><strong>0%</strong></div>
  </div>
  <div class="section-title"><h2>المواد الدراسية</h2><button onclick="setPage('subjects')">عرض الكل</button></div>
  ${subjectCards(subjects.slice(0, 4))}`;
}

function subjectCards(items) {
  return `<div class="cards-grid">${items.map(s => `
    <button class="subject-card" onclick="openSubject(${s.id})">
      <span class="subject-icon">${s.icon}</span>
      <h3>${escapeHTML(s.name)}</h3>
      <p>${escapeHTML(s.description)}</p>
      <small>${escapeHTML(s.grade)}</small>
    </button>`).join("")}</div>`;
}

function subjectsPage() {
  return `<div class="page-head"><h1>المواد الدراسية</h1><p>اختر المادة التي تريد مذاكرتها</p></div>
    ${subjectCards(subjects)}`;
}

function openSubject(id) {
  state.subject = subjects.find(s => s.id === id);
  state.page = "subject";
  render();
}

function subjectPage() {
  if (!state.subject) return subjectsPage();

  return `<div class="page-head">
    <button class="btn btn-outline" onclick="setPage('subjects')">← رجوع للمواد</button>
    <h1>${escapeHTML(state.subject.name)}</h1>
    <p>${escapeHTML(state.subject.description)}</p>
  </div>
  <div class="section-title"><h2>الدروس</h2></div>
  <div class="lesson-list">${demoLessons.map(lesson => `
    <div class="lesson-card">
      <div><h3>${escapeHTML(lesson.title)}</h3><small>${lesson.duration}</small></div>
      <button class="btn" onclick="openLesson(${lesson.id})">عرض الدرس</button>
    </div>`).join("")}</div>`;
}

function openLesson(id) {
  state.lesson = demoLessons.find(l => l.id === id);
  state.page = "lesson";
  render();
}

function lessonPage() {
  if (!state.lesson) return subjectPage();

  return `<div class="page-head">
    <button class="btn btn-outline" onclick="setPage('subject')">رجوع</button>
    <h1>${escapeHTML(state.lesson.title)}</h1>
    <p>مدة الدرس: ${state.lesson.duration}</p>
  </div>
  <div class="panel">
    <div class="video-placeholder">🎬<p>مكان عرض الفيديو التعليمي</p></div>
    <p>يمكن إضافة رابط الفيديو والملف التعليمي عند تجهيز محتوى الدرس.</p>
  </div>`;
}

function examsPage() {
  return `<div class="page-head"><h1>الامتحانات</h1><p>تدرب واختبر مستواك</p></div>
  <div class="cards-grid">
    <div class="panel"><h3>اختبار سريع</h3><p>اختبر معلوماتك في مجموعة قصيرة.</p><button class="btn" onclick="toast('الاختبارات قيد التجهيز')">ابدأ</button></div>
    <div class="panel"><h3>امتحان شامل</h3><p>تدريب شامل على المنهج.</p><button class="btn" onclick="toast('الاختبارات قيد التجهيز')">ابدأ</button></div>
  </div>`;
}

function libraryPage() {
  return `<div class="page-head"><h1>المكتبة</h1><p>ملخصات ومذكرات وملفات تعليمية</p></div>
  <div class="empty-state"><span>📚</span><h3>المكتبة قيد التجهيز</h3><p>سيتم إضافة الملفات التعليمية قريبًا.</p></div>`;
}

function progressPage() {
  return `<div class="page-head"><h1>تقدمي الدراسي</h1><p>تابع إنجازك وخطواتك</p></div>
  <div class="panel"><h3>نسبة الإنجاز</h3><div class="progress-track"><div class="progress-fill" style="width:0%"></div></div><p>0% مكتمل</p></div>`;
}

function communityPage() {
  return `<div class="page-head"><h1>مجتمع الطلاب</h1><p>مساحة للتواصل والتعاون الدراسي</p></div>
  <div class="empty-state"><span>◎</span><h3>المجتمع قيد التطوير</h3><p>ستتوفر المجموعات والمناقشات لاحقًا.</p></div>`;
}

function notificationsPage() {
  const announcements = state.announcements || [];
  return `<div class="page-head"><h1>الإشعارات</h1></div>
  ${announcements.length ? announcements.map(a => `<div class="panel"><h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.body)}</p></div>`).join("") :
  `<div class="empty-state"><span>♢</span><h3>لا توجد إشعارات حاليًا</h3></div>`}`;
}

function profilePage() {
  const user = state.user || {};
  return `<div class="page-head"><h1>الملف الشخصي</h1></div>
  <div class="panel">
    <h3>${escapeHTML(user.name)}</h3>
    <p>${escapeHTML(user.email)}</p>
    <p>الصفة: ${roleName(user.role)}</p>
    <p>الصف الدراسي: ${escapeHTML(user.grade || "غير محدد")}</p>
  </div>`;
}

function settingsPage() {
  return `<div class="page-head"><h1>الإعدادات</h1></div>
  <div class="panel"><p>إعدادات الحساب والمنصة.</p><button class="btn btn-outline" onclick="logout()">تسجيل الخروج</button></div>`;
                          }

function adminPage() {
  if (!isOwner() && !isAdmin()) {
    toast("غير مسموح بالدخول");
    return "";
  }

  return `<div class="page-head">
    <h1>${isOwner() ? "إدارة المنصة" : "لوحة المشرف"}</h1>
    <p>${isOwner() ? "إدارة المالك" : "الأدوات الممنوحة للمشرف"}</p>
  </div>
  <div class="cards-grid">
    ${isOwner() ? `<div class="panel">
      <h3>إدارة المشرفين</h3>
      <p>إضافة مشرفين وإدارة صلاحياتهم.</p>
      <button class="btn" onclick="setPage('admins')">فتح إدارة المشرفين</button>
    </div>
    <div class="panel">
      <h3>إدارة الطلاب</h3>
      <p>عرض حسابات الطلاب المسجلة على هذا الجهاز.</p>
      <button class="btn" onclick="setPage('manageStudents')">عرض الطلاب</button>
    </div>` : ""}
    <div class="panel">
      <h3>الإعلانات</h3>
      <p>إدارة إعلانات المنصة.</p>
      ${hasPermission("announcement_manage") ?
        `<button class="btn" onclick="setPage('manageAnnouncements')">إدارة الإعلانات</button>` :
        `<p>لا تمتلك صلاحية إدارة الإعلانات.</p>`}
    </div>
  </div>`;
}

function adminsPage() {
  if (!isOwner()) {
    toast("هذه الصفحة للمالك فقط");
    return "";
  }

  return `<div class="page-head">
    <button class="btn btn-outline" onclick="setPage('admin')">رجوع</button>
    <h1>إدارة المشرفين</h1>
  </div>
  <div class="panel">
    <form onsubmit="addAdmin(event)">
      <div class="field"><label>اسم المشرف</label><input id="adminName" required></div>
      <div class="field"><label>البريد الإلكتروني</label><input id="adminEmail" type="email" required></div>
      <div class="field"><label>كلمة المرور</label><input id="adminPassword" type="password" minlength="6" required></div>
      <div class="field"><label>الصلاحيات</label>
        <label><input type="checkbox" value="announcement_manage" name="adminPermission"> إدارة الإعلانات</label>
        <label><input type="checkbox" value="student_view" name="adminPermission"> عرض الطلاب</label>
      </div>
      <button class="btn" type="submit">إضافة مشرف</button>
    </form>
  </div>
  <div class="section-title"><h2>المشرفون الحاليون</h2></div>
  ${state.admins.map(a => `<div class="panel admin-row">
    <div><h3>${escapeHTML(a.name)}</h3><p>${escapeHTML(a.email)}</p></div>
    <button class="btn btn-danger" onclick="removeAdmin('${a.id}')">حذف</button>
  </div>`).join("") || `<div class="empty-state">لا يوجد مشرفون مضافون</div>`}`;
}

function addAdmin(event) {
  event.preventDefault();

  if (!isOwner()) {
    toast("المالك فقط يستطيع إضافة المشرفين");
    return;
  }

  const name = document.getElementById("adminName").value.trim();
  const email = document.getElementById("adminEmail").value.trim().toLowerCase();
  const password = document.getElementById("adminPassword").value;
  const permissions = [...document.querySelectorAll('input[name="adminPermission"]:checked')]
    .map(el => el.value);

  if (state.admins.some(a => a.email === email) ||
      state.students.some(s => s.email === email)) {
    toast("البريد الإلكتروني مستخدم بالفعل");
    return;
  }

  state.admins.push({
    id: "AD-" + Date.now(),
    name,
    email,
    password,
    role: "ADMIN",
    permissions,
    createdAt: new Date().toISOString()
  });

  saveData();
  toast("تمت إضافة المشرف");
  render();
}

function removeAdmin(id) {
  if (!isOwner()) {
    toast("المالك فقط يستطيع حذف المشرفين");
    return;
  }

  state.admins = state.admins.filter(a => a.id !== id);
  saveData();
  render();
}

function manageStudentsPage() {
  if (!isOwner()) {
    toast("هذه الصفحة للمالك فقط");
    return "";
  }

  return `<div class="page-head">
    <button class="btn btn-outline" onclick="setPage('admin')">رجوع</button>
    <h1>إدارة الطلاب</h1>
    <p>عدد الطلاب المسجلين: ${state.students.length}</p>
  </div>
  ${state.students.map(s => `<div class="panel admin-row">
    <div><h3>${escapeHTML(s.name)}</h3>
      <p>${escapeHTML(s.email)}</p>
      <small>${escapeHTML(s.grade || "")}</small>
    </div>
    <button class="btn btn-danger" onclick="removeStudent('${s.id}')">حذف</button>
  </div>`).join("") || `<div class="empty-state">لا يوجد طلاب مسجلون</div>`}`;
}

function removeStudent(id) {
  if (!isOwner()) {
    toast("المالك فقط يستطيع حذف الطلاب");
    return;
  }

  state.students = state.students.filter(s => s.id !== id);
  saveData();
  render();
}

function manageAnnouncementsPage() {
  if (!isOwner() && !hasPermission("announcement_manage")) {
    toast("ليس لديك صلاحية إدارة الإعلانات");
    return "";
  }

  return `<div class="page-head">
    <button class="btn btn-outline" onclick="setPage('admin')">رجوع</button>
    <h1>إدارة الإعلانات</h1>
  </div>
  <div class="panel">
    <form onsubmit="addAnnouncement(event)">
      <div class="field"><label>عنوان الإعلان</label><input id="announcementTitle" required></div>
      <div class="field"><label>نص الإعلان</label><textarea id="announcementBody" required></textarea></div>
      <button class="btn" type="submit">نشر الإعلان</button>
    </form>
  </div>
  ${state.announcements.map(a => `<div class="panel">
    <h3>${escapeHTML(a.title)}</h3><p>${escapeHTML(a.body)}</p>
    <button class="btn btn-danger" onclick="removeAnnouncement('${a.id}')">حذف</button>
  </div>`).join("")}`;
}

function addAnnouncement(event) {
  event.preventDefault();

  if (!isOwner() && !hasPermission("announcement_manage")) {
    toast("ليس لديك صلاحية");
    return;
  }

  state.announcements.unshift({
    id: "AN-" + Date.now(),
    title: document.getElementById("announcementTitle").value.trim(),
    body: document.getElementById("announcementBody").value.trim(),
    createdAt: new Date().toISOString()
  });

  saveData();
  toast("تم نشر الإعلان");
  render();
}

function removeAnnouncement(id) {
  if (!isOwner() && !hasPermission("announcement_manage")) {
    toast("ليس لديك صلاحية");
    return;
  }

  state.announcements = state.announcements.filter(a => a.id !== id);
  saveData();
  render();
}

function render() {
  if (!app) return;

  if (state.page === "admins" && !isOwner()) {
    state.page = "home";
    toast("هذه الصفحة للمالك فقط");
  }

  if (state.page === "manageStudents" && !isOwner()) {
    state.page = "home";
    toast("هذه الصفحة للمالك فقط");
  }

  let content = "";

  switch (state.page) {
    case "welcome":
      app.innerHTML = welcomePage();
      return;
    case "login":
      app.innerHTML = loginPage();
      return;
    case "register":
      app.innerHTML = registerPage();
      return;
    case "home":
      content = homePage();
      break;
    case "subjects":
      content = subjectsPage();
      break;
    case "subject":
      content = subjectPage();
      break;
    case "lesson":
      content = lessonPage();
      break;
    case "exams":
      content = examsPage();
      break;
    case "library":
      content = libraryPage();
      break;
    case "progress":
      content = progressPage();
      break;
    case "community":
      content = communityPage();
      break;
    case "notifications":
      content = notificationsPage();
      break;
    case "profile":
      content = profilePage();
      break;
    case "settings":
      content = settingsPage();
      break;
    case "admin":
      content = adminPage();
      break;
    case "admins":
      content = adminsPage();
      break;
    case "manageStudents":
      content = manageStudentsPage();
      break;
    case "manageAnnouncements":
      content = manageAnnouncementsPage();
      break;
    default:
      content = homePage();
  }

  app.innerHTML = shell(content);
}

loadData();
render();
