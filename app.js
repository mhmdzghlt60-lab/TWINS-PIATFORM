"use strict";

/* رحلة البكالوريا - النسخة المتصلة بـ Supabase */

const APP = {
  name: "رحلة البكالوريا",
  slogan: "رحلتك نحو التفوق تبدأ من هنا"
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
  { id: 1, title: "مقدمة الدرس الأول", duration: "20 دقيقة" },
  { id: 2, title: "شرح المفاهيم الأساسية", duration: "35 دقيقة" },
  { id: 3, title: "تدريبات وتطبيقات", duration: "25 دقيقة" }
];

let state = {
  user: null,
  page: "welcome",
  grade: "",
  track: "",
  subject: null,
  lesson: null,
  sidebarOpen: false,
  announcements: [],
  authLoading: false
};

const app = document.getElementById("app");

/* أدوات مساعدة */

function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;

  el.textContent = message;
  el.classList.add("show");

  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => {
    el.classList.remove("show");
  }, 3200);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));
}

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

/* بيانات الحساب والصلاحيات */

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

function roleName(role) {
  return role === "OWNER" ? "المالك" :
    role === "ADMIN" ? "مشرف" : "طالب";
}

/* التنقل */

function setPage(page) {
  const ownerOnlyPages = ["admins", "manageStudents"];

  if (!state.user &&
      !["welcome", "login", "register"].includes(page)) {
    state.page = "login";
    render();
    return;
  }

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

/* تسجيل الخروج */

async function logout() {
  try {
    const { error } = await supabaseClient.auth.signOut();

    if (error) throw error;

    state.user = null;
    state.page = "welcome";

    render();
    toast("تم تسجيل الخروج");

  } catch (error) {
    console.error(error);
    toast("تعذر تسجيل الخروج");
  }
}

/* الإعلانات المحلية المؤقتة */

function loadData() {
  state.announcements = readStore("rb_announcements", []);
}

function saveAnnouncements() {
  writeStore("rb_announcements", state.announcements);
}

/* التصميم الرئيسي */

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
      ${state.user
        ? `<button class="icon-btn mobile-menu"
            onclick="toggleSidebar()">☰</button>`
        : ""}
      ${brand()}
    </div>

    <div class="top-actions">
      ${state.user ? `
        <span class="user-chip">
          ${escapeHTML(state.user.name)}
          · ${roleName(state.user.role)}
        </span>

        <button class="icon-btn"
          title="الملف الشخصي"
          onclick="setPage('profile')">👤</button>

        <button class="icon-btn"
          title="الإشعارات"
          onclick="setPage('notifications')">♢</button>
      ` : ""}
    </div>
  </header>`;
}

function navItem(page, icon, label) {
  return `<button class="nav-btn ${state.page === page ? "active" : ""}"
    onclick="setPage('${page}')">
    <span class="nav-icon">${icon}</span>
    ${label}
  </button>`;
}

function sidebar() {
  if (!state.user) return "";

  return `<aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
    <div class="side-label">القائمة الرئيسية</div>

    ${navItem("home", "⌂", "الرئيسية")}
    ${navItem("subjects", "▤", "المواد الدراسية")}
    ${navItem("exams", "✎", "الامتحانات")}
    ${navItem("library", "▣", "المكتبة")}
    ${navItem("progress", "▥", "تقدمي الدراسي")}
    ${navItem("community", "◎", "مجتمع الطلاب")}
    ${navItem("notifications", "♢", "الإشعارات")}

    <div class="side-label">حسابي</div>

    ${navItem("profile", "♙", "الملف الشخصي")}
    ${navItem("settings", "⚙", "الإعدادات")}

    ${(isOwner() || isAdmin()) ? `
      <div class="side-label">الإدارة</div>
      ${navItem(
        "admin",
        isOwner() ? "♛" : "⚙",
        isOwner() ? "إدارة المنصة" : "لوحة المشرف"
      )}
    ` : ""}

    <button class="nav-btn" onclick="logout()">
      <span class="nav-icon">⇥</span>
      تسجيل الخروج
    </button>

    <div class="notice" style="margin-top:20px">
      منصة رحلة البكالوريا<br>
      نسخة قيد التطوير
    </div>
  </aside>`;
}

function shell(content) {
  return `${header()}
    <div class="layout">
      ${sidebar()}

      <main class="main">
        ${content}

        <div class="footer">
          © ${new Date().getFullYear()}
          رحلة البكالوريا — جميع الحقوق محفوظة
        </div>
      </main>
    </div>`;
}

/* الصفحة الترحيبية */

function welcomePage() {
  return `<div class="form-wrap" style="text-align:center;margin-top:7vh">

    <div class="brand-mark"
      style="margin:auto;width:85px;height:85px;font-size:48px">
      ر
    </div>

    <h2 style="margin-top:17px">رحلة البكالوريا</h2>

    <p>${APP.slogan}</p>

    <div class="hero" style="text-align:right;margin:25px 0;padding:22px">
      <h1>مستقبلك يبدأ بخطوة</h1>

      <p>
        بيئة تعليمية تجمع الشرح والمراجعة والتدريب
        ومتابعة مستواك الدراسي في مكان واحد.
      </p>
    </div>

    <button class="btn" onclick="setPage('login')">
      ابدأ رحلتك الآن
    </button>

    <button class="btn btn-outline"
      style="width:100%;margin-top:10px"
      onclick="setPage('register')">
      إنشاء حساب طالب
    </button>

    <div class="form-foot">
      منصة تعليمية مصرية لجميع طلاب الثانوية
    </div>

  </div>`;
}

/* صفحة تسجيل الدخول */

function loginPage() {
  return `<div class="form-wrap">

    <h2>تسجيل الدخول</h2>

    <p>أهلاً بعودتك إلى رحلة البكالوريا</p>

    <form onsubmit="login(event)">

      <div class="field">
        <label>البريد الإلكتروني</label>
        <input id="loginEmail"
          type="email"
          required
          autocomplete="username"
          placeholder="name@example.com">
      </div>

      <div class="field">
        <label>كلمة المرور</label>
        <input id="loginPassword"
          type="password"
          required
          autocomplete="current-password"
          placeholder="كلمة المرور">
      </div>

      <button class="btn" type="submit" id="loginSubmit">
        دخول
      </button>

    </form>

    <div class="form-foot">
      ليس لديك حساب؟
      <button onclick="setPage('register')">
        أنشئ حسابًا
      </button>
    </div>

  </div>`;
}

/* صفحة إنشاء حساب طالب */

function registerPage() {
  return `<div class="form-wrap">

    <h2>إنشاء حساب طالب</h2>

    <p>ابدأ رحلتك التعليمية الآن</p>

    <form onsubmit="registerStudent(event)">

      <div class="field">
        <label>الاسم الكامل</label>
        <input id="regName"
          required
          maxlength="100"
          autocomplete="name">
      </div>

      <div class="field">
        <label>البريد الإلكتروني</label>
        <input id="regEmail"
          type="email"
          required
          autocomplete="email">
      </div>

      <div class="field">
        <label>كلمة المرور</label>
        <input id="regPassword"
          type="password"
          minlength="6"
          required
          autocomplete="new-password">
      </div>

      <div class="field">
        <label>الصف الدراسي</label>

        <select id="regGrade" required>
          <option value="">اختر الصف</option>
          <option>أولى بكالوريا</option>
          <option>تانية بكالوريا</option>
          <option>تالتة ثانوي</option>
        </select>
      </div>

      <button class="btn" type="submit" id="registerSubmit">
        إنشاء الحساب
      </button>

    </form>

    <div class="form-foot">
      <button onclick="setPage('login')">
        العودة لتسجيل الدخول
      </button>
    </div>

  </div>`;
    }
/* =====================================
   الجزء الثاني: ربط الحسابات بـ Supabase
===================================== */

/* التأكد من وجود اتصال Supabase */

function checkSupabase() {
  if (
    typeof supabaseClient === "undefined" ||
    !supabaseClient ||
    !supabaseClient.auth
  ) {
    throw new Error("تعذر الاتصال بخدمة الحسابات");
  }
}

/* جلب بيانات المستخدم من قاعدة البيانات */

async function fetchProfile(authUser) {
  checkSupabase();

  const { data, error } = await supabaseClient
    .from("profiles")
    .select("id,email,full_name,grade,role,permissions")
    .eq("id", authUser.id)
    .maybeSingle();

  if (error) {
    console.error("Profile error:", error);
    throw new Error("تعذر تحميل بيانات حسابك");
  }

  if (!data) {
    throw new Error("لم يتم العثور على ملف حسابك في قاعدة البيانات");
  }

  return {
    id: data.id,
    email: data.email || authUser.email || "",
    name: data.full_name || "طالب",
    grade: data.grade || "",
    role: data.role || "STUDENT",
    permissions: Array.isArray(data.permissions)
      ? data.permissions
      : []
  };
}

/* تسجيل الدخول الحقيقي */

async function login(event) {
  event.preventDefault();

  const email = document.getElementById("loginEmail").value.trim();
  const password = document.getElementById("loginPassword").value;

  const button = document.getElementById("loginSubmit");

  try {
    checkSupabase();

    button.disabled = true;
    button.textContent = "جارٍ تسجيل الدخول...";

    const { data, error } = await supabaseClient.auth
      .signInWithPassword({
        email,
        password
      });

    if (error) {
      throw error;
    }

    const profile = await fetchProfile(data.user);

    state.user = profile;
    state.grade = profile.grade;
    state.page = "home";

    render();

    toast("تم تسجيل الدخول بنجاح");

  } catch (error) {
    console.error("Login error:", error);

    let message = "تعذر تسجيل الدخول";

    if (error.message?.toLowerCase().includes("invalid login")) {
      message = "البريد الإلكتروني أو كلمة المرور غير صحيحة";
    } else if (
      error.message?.toLowerCase().includes("email not confirmed")
    ) {
      message = "يجب تأكيد البريد الإلكتروني أولاً";
    } else if (error.message) {
      message = error.message;
    }

    toast(message);

    if (button) {
      button.disabled = false;
      button.textContent = "دخول";
    }
  }
}

/* إنشاء حساب طالب جديد */

async function registerStudent(event) {
  event.preventDefault();

  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPassword").value;
  const grade = document.getElementById("regGrade").value;

  const button = document.getElementById("registerSubmit");

  if (!name || !email || !password || !grade) {
    toast("يرجى استكمال جميع البيانات");
    return;
  }

  if (password.length < 6) {
    toast("كلمة المرور يجب ألا تقل عن 6 أحرف");
    return;
  }

  try {
    checkSupabase();

    button.disabled = true;
    button.textContent = "جارٍ إنشاء الحساب...";

    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          grade: grade
        }
      }
    });

    if (error) {
      throw error;
    }

    /*
      لا نرسل role من نموذج التسجيل.
      قاعدة البيانات تنشئ الحساب بدور STUDENT.
    */

    if (data.session && data.user) {
      const profile = await fetchProfile(data.user);

      state.user = profile;
      state.grade = profile.grade;
      state.page = "home";

      render();

      toast("تم إنشاء حسابك بنجاح");

    } else {
      state.page = "login";
      render();

      toast("تم إنشاء الحساب. راجع بريدك الإلكتروني لتأكيده ثم سجل الدخول.");
    }

  } catch (error) {
    console.error("Registration error:", error);

    let message = error.message || "تعذر إنشاء الحساب";

    if (message.toLowerCase().includes("already registered")) {
      message = "هذا البريد الإلكتروني مسجل بالفعل";
    }

    toast(message);

    if (button) {
      button.disabled = false;
      button.textContent = "إنشاء الحساب";
    }
  }
}

/* استعادة الجلسة عند فتح الموقع */

async function initializeApp() {
  loadData();

  try {
    checkSupabase();

    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
      throw error;
    }

    if (data.session?.user) {
      state.user = await fetchProfile(data.session.user);
      state.grade = state.user.grade;
      state.page = "home";
    } else {
      state.user = null;
      state.page = "welcome";
    }

  } catch (error) {
    console.error("Initialization error:", error);

    state.user = null;
    state.page = "welcome";

    toast(error.message || "تعذر تحميل الحساب");
  }

  render();

  /* متابعة تغير حالة تسجيل الدخول */

  if (
    typeof supabaseClient !== "undefined" &&
    supabaseClient.auth
  ) {
    supabaseClient.auth.onAuthStateChange((event, session) => {

      setTimeout(async () => {
        try {
          if (session?.user) {
            state.user = await fetchProfile(session.user);
            state.grade = state.user.grade;
            state.page = "home";
          } else {
            state.user = null;
            state.page = "welcome";
          }

          render();

        } catch (error) {
          console.error("Auth state error:", error);

          state.user = null;
          state.page = "welcome";

          render();
          toast("تعذر تحميل بيانات الحساب");
        }
      }, 0);

    });
  }
}

/* =====================================
   الصفحات الرئيسية
===================================== */

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  render();
}

function homePage() {
  const user = currentUser();

  return shell(`
    <section class="welcome-card">
      <div>
        <span class="eyebrow">مرحباً بك في رحلتك التعليمية</span>

        <h1>
          أهلاً بك،
          ${escapeHTML(user?.name || "طالب")}
        </h1>

        <p>
          ابدأ يومك بخطوة جديدة نحو التفوق.
        </p>
      </div>

      <div class="welcome-icon">🎓</div>
    </section>

    <section class="section">
      <div class="section-heading">
        <h2>ماذا تريد أن تفعل اليوم؟</h2>
      </div>

      <div class="cards-grid">

        <div class="feature-card" onclick="setPage('subjects')">
          <div class="feature-icon">📚</div>
          <h3>المواد الدراسية</h3>
          <p>اكتشف المواد والدروس التعليمية.</p>
        </div>

        <div class="feature-card" onclick="setPage('exams')">
          <div class="feature-icon">📝</div>
          <h3>الامتحانات</h3>
          <p>اختبر معلوماتك وتدرب باستمرار.</p>
        </div>

        <div class="feature-card" onclick="setPage('library')">
          <div class="feature-icon">📂</div>
          <h3>المكتبة</h3>
          <p>مكان واحد للمذكرات والملفات.</p>
        </div>

        <div class="feature-card" onclick="setPage('progress')">
          <div class="feature-icon">📊</div>
          <h3>تقدمي الدراسي</h3>
          <p>تابع رحلتك التعليمية.</p>
        </div>

        <div class="feature-card" onclick="setPage('community')">
          <div class="feature-icon">💬</div>
          <h3>مجتمع الطلاب</h3>
          <p>مساحة للتواصل والتعلم.</p>
        </div>

        <div class="feature-card" onclick="setPage('profile')">
          <div class="feature-icon">👤</div>
          <h3>حسابي</h3>
          <p>راجع بيانات حسابك.</p>
        </div>

      </div>
    </section>

    <section class="section">
      <h2>الإعلانات</h2>

      <div class="notice">
        الإعلانات المعروضة هنا محفوظة على هذا الجهاز فقط،
        وليست منشورة لجميع الطلاب.
      </div>

      ${state.announcements.length
        ? state.announcements.map(item => `
          <div class="announcement-card">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.text)}</p>
          </div>
        `).join("")
        : `<p class="muted">لا توجد إعلانات محلية حالياً.</p>`
      }
    </section>
  `);
}

/* صفحة المواد */

function subjectsPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">التعلم والمعرفة</span>
      <h1>المواد الدراسية</h1>
      <p>اختر المادة التي تريد مذاكرتها.</p>
    </div>

    <div class="cards-grid">
      ${subjects.map(subject => `
        <div class="subject-card"
          onclick="openSubject(${subject.id})">

          <div class="feature-icon">${subject.icon}</div>

          <h3>${escapeHTML(subject.name)}</h3>

          <p>${escapeHTML(subject.description)}</p>

          <span class="subject-grade">
            ${escapeHTML(subject.grade)}
          </span>

          <button class="btn btn-outline">
            عرض المادة
          </button>
        </div>
      `).join("")}
    </div>
  `);
}

function openSubject(id) {
  state.subject = subjects.find(item => item.id === id);

  if (!state.subject) {
    toast("المادة غير موجودة");
    return;
  }

  setPage("subject");
}

function subjectPage() {
  if (!state.subject) {
    return subjectsPage();
  }

  return shell(`
    <button class="back-btn" onclick="setPage('subjects')">
      ← العودة إلى المواد
    </button>

    <div class="page-heading">
      <div class="feature-icon">${state.subject.icon}</div>

      <h1>${escapeHTML(state.subject.name)}</h1>

      <p>${escapeHTML(state.subject.description)}</p>
    </div>

    <section class="section">
      <h2>الدروس التعليمية</h2>

      ${demoLessons.map(lesson => `
        <div class="lesson-card"
          onclick="openLesson(${lesson.id})">

          <div>
            <h3>${escapeHTML(lesson.title)}</h3>
            <p>${escapeHTML(lesson.duration)}</p>
          </div>

          <span>▶</span>
        </div>
      `).join("")}

      <div class="notice">
        هذه دروس تجريبية لعرض شكل المنصة.
        سيتم ربط المحتوى الحقيقي لاحقاً.
      </div>
    </section>
  `);
}

function openLesson(id) {
  state.lesson = demoLessons.find(item => item.id === id);

  if (!state.lesson) {
    toast("الدرس غير موجود");
    return;
  }

  setPage("lesson");
}

function lessonPage() {
  if (!state.lesson) {
    return subjectPage();
  }

  return shell(`
    <button class="back-btn" onclick="setPage('subject')">
      ← العودة إلى المادة
    </button>

    <div class="page-heading">
      <span class="eyebrow">الدرس التعليمي</span>

      <h1>${escapeHTML(state.lesson.title)}</h1>

      <p>مدة الدرس: ${escapeHTML(state.lesson.duration)}</p>
    </div>

    <div class="video-placeholder">
      <div class="feature-icon">▶</div>
      <h2>مساحة عرض الدرس</h2>
      <p>سيتم إضافة رابط الفيديو والمحتوى التعليمي لاحقاً.</p>
    </div>
  `);
  }
/* =====================================
   الجزء الثالث: بقية صفحات المنصة
===================================== */

/* الامتحانات */

function examsPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">التقييم والتدريب</span>
      <h1>الامتحانات</h1>
      <p>استعد للامتحانات من خلال التدريب المستمر.</p>
    </div>

    <div class="cards-grid">

      <div class="feature-card">
        <div class="feature-icon">📝</div>
        <h3>امتحان سريع</h3>
        <p>اختبر معلوماتك في وقت قصير.</p>
        <span class="badge">قريباً</span>
      </div>

      <div class="feature-card">
        <div class="feature-icon">📋</div>
        <h3>امتحان شامل</h3>
        <p>اختبار شامل على محتوى المنهج.</p>
        <span class="badge">قريباً</span>
      </div>

      <div class="feature-card">
        <div class="feature-icon">🏆</div>
        <h3>نتائجي</h3>
        <p>تابع نتائج اختباراتك.</p>
        <span class="badge">قريباً</span>
      </div>

    </div>
  `);
}

/* المكتبة */

function libraryPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">مصادر التعلم</span>
      <h1>المكتبة التعليمية</h1>
      <p>مساحة المذكرات والملفات التعليمية.</p>
    </div>

    <div class="empty-state">
      <div class="feature-icon">📚</div>
      <h2>المكتبة قيد التجهيز</h2>
      <p>سيتم إضافة المذكرات والملفات التعليمية قريباً.</p>
    </div>
  `);
}

/* التقدم الدراسي */

function progressPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">إنجازاتك</span>
      <h1>تقدمي الدراسي</h1>
      <p>تابع تقدمك في رحلة البكالوريا.</p>
    </div>

    <div class="stats-grid">

      <div class="stat-card">
        <span>📚</span>
        <h2>0</h2>
        <p>دروس مكتملة</p>
      </div>

      <div class="stat-card">
        <span>📝</span>
        <h2>0</h2>
        <p>امتحانات</p>
      </div>

      <div class="stat-card">
        <span>🏆</span>
        <h2>0%</h2>
        <p>نسبة الإنجاز</p>
      </div>

    </div>

    <div class="notice">
      إحصائيات التقدم ستعمل بعد ربط الدروس والامتحانات بقاعدة البيانات.
    </div>
  `);
}

/* مجتمع الطلاب */

function communityPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">معاً نتعلم</span>
      <h1>مجتمع الطلاب</h1>
      <p>مساحة التواصل والتعاون بين الطلاب.</p>
    </div>

    <div class="empty-state">
      <div class="feature-icon">💬</div>
      <h2>المجتمع قيد التجهيز</h2>
      <p>سيتم تفعيل المحادثات والمجموعات لاحقاً.</p>
    </div>
  `);
}

/* الإشعارات */

function notificationsPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">آخر المستجدات</span>
      <h1>الإشعارات</h1>
    </div>

    <div class="empty-state">
      <div class="feature-icon">🔔</div>
      <h2>لا توجد إشعارات</h2>
      <p>ستظهر هنا إشعارات حسابك عند تفعيل الخدمة.</p>
    </div>
  `);
}

/* الملف الشخصي */

function profilePage() {
  const user = currentUser();

  if (!user) return loginPage();

  return shell(`
    <div class="page-heading">
      <span class="eyebrow">حسابك الشخصي</span>
      <h1>الملف الشخصي</h1>
    </div>

    <div class="profile-card">

      <div class="profile-avatar">👤</div>

      <h2>${escapeHTML(user.name)}</h2>

      <p>${escapeHTML(user.email)}</p>

      <div class="profile-info">
        <div>
          <span>الصف الدراسي</span>
          <strong>${escapeHTML(user.grade || "غير محدد")}</strong>
        </div>

        <div>
          <span>نوع الحساب</span>
          <strong>${roleName(user.role)}</strong>
        </div>

        <div>
          <span>رقم الحساب</span>
          <strong>${escapeHTML(user.id)}</strong>
        </div>
      </div>

      <button class="btn btn-outline"
        onclick="logout()">
        تسجيل الخروج
      </button>

    </div>
  `);
}

/* الإعدادات */

function settingsPage() {
  return shell(`
    <div class="page-heading">
      <span class="eyebrow">تخصيص الحساب</span>
      <h1>الإعدادات</h1>
    </div>

    <div class="settings-card">
      <h3>الحساب</h3>
      <p>إدارة جلسة تسجيل الدخول الخاصة بك.</p>

      <button class="btn btn-outline"
        onclick="logout()">
        تسجيل الخروج
      </button>
    </div>

    <div class="settings-card">
      <h3>معلومات المنصة</h3>
      <p>رحلة البكالوريا — منصة تعليمية مصرية.</p>
      <p>الإصدار الأول المتصل بنظام الحسابات.</p>
    </div>
  `);
}

/* =====================================
   لوحة الإدارة
===================================== */

function adminPage() {
  if (!isOwner() && !isAdmin()) {
    toast("ليس لديك صلاحية الدخول");
    return homePage();
  }

  return shell(`
    <div class="page-heading">
      <span class="eyebrow">لوحة التحكم</span>

      <h1>
        ${isOwner() ? "لوحة المالك" : "لوحة المشرف"}
      </h1>

      <p>مرحباً ${escapeHTML(currentUser().name)}</p>
    </div>

    ${isOwner() ? `
      <div class="notice success">
        أنت مسجل بصلاحية المالك OWNER من قاعدة البيانات.
        لا يمكن إنشاء مالك آخر من واجهة التسجيل العامة.
      </div>

      <div class="cards-grid">

        <div class="feature-card"
          onclick="setPage('admins')">
          <div class="feature-icon">🛡️</div>
          <h3>إدارة المشرفين</h3>
          <p>إدارة حسابات المشرفين وصلاحياتهم.</p>
        </div>

        <div class="feature-card"
          onclick="setPage('manageStudents')">
          <div class="feature-icon">👥</div>
          <h3>إدارة الطلاب</h3>
          <p>إدارة حسابات الطلاب.</p>
        </div>

        <div class="feature-card"
          onclick="setPage('manageAnnouncements')">
          <div class="feature-icon">📢</div>
          <h3>الإعلانات</h3>
          <p>إعلانات محلية على هذا الجهاز فقط.</p>
        </div>

      </div>
    ` : `
      <div class="notice">
        صلاحيات المشرف محددة من قاعدة البيانات.
      </div>

      ${hasPermission("announcement_manage") ? `
        <button class="btn"
          onclick="setPage('manageAnnouncements')">
          إدارة الإعلانات المحلية
        </button>
      ` : ""}
    `}

    <div class="notice warning">
      إدارة المستخدمين وتعيين المشرفين تحتاج إلى إعداد
      وظائف خلفية آمنة قبل تفعيلها.
      هذه الواجهة لا تمنح أي صلاحيات إدارية بنفسها.
    </div>
  `);
}

/* إدارة المشرفين */

function adminsPage() {
  if (!isOwner()) {
    toast("هذه الصفحة للمالك فقط");
    return homePage();
  }

  return shell(`
    <button class="back-btn" onclick="setPage('admin')">
      ← العودة إلى لوحة الإدارة
    </button>

    <div class="page-heading">
      <h1>إدارة المشرفين</h1>
      <p>إدارة صلاحيات فريق المنصة.</p>
    </div>

    <div class="notice warning">
      لم يتم تفعيل إنشاء المشرفين بعد.
      سنربط هذه الصفحة بوظيفة خلفية آمنة تتحقق من هوية المالك
      قبل إنشاء أي مشرف أو تعديل صلاحياته.
    </div>
  `);
}

/* إدارة الطلاب */

function manageStudentsPage() {
  if (!isOwner()) {
    toast("هذه الصفحة للمالك فقط");
    return homePage();
  }

  return shell(`
    <button class="back-btn" onclick="setPage('admin')">
      ← العودة إلى لوحة الإدارة
    </button>

    <div class="page-heading">
      <h1>إدارة الطلاب</h1>
      <p>إدارة حسابات الطلاب المسجلين.</p>
    </div>

    <div class="notice warning">
      إدارة الطلاب لم يتم تفعيلها بعد.
      سيتم ربطها بقاعدة البيانات من خلال صلاحيات آمنة،
      ولن يتم حذف أي حساب من المتصفح مباشرة.
    </div>
  `);
}

/* إدارة الإعلانات المحلية */

function manageAnnouncementsPage() {
  if (
    !isOwner() &&
    !hasPermission("announcement_manage")
  ) {
    toast("ليس لديك صلاحية");
    return homePage();
  }

  return shell(`
    <button class="back-btn" onclick="setPage('admin')">
      ← العودة إلى لوحة الإدارة
    </button>

    <div class="page-heading">
      <h1>إدارة الإعلانات</h1>
      <p>إضافة إعلانات محفوظة على جهازك.</p>
    </div>

    <div class="notice warning">
      تنبيه: الإعلانات هنا محلية فقط،
      ولا تظهر للطلاب الآخرين.
    </div>

    <form onsubmit="addAnnouncement(event)"
      class="settings-card">

      <div class="field">
        <label>عنوان الإعلان</label>
        <input id="announcementTitle"
          required maxlength="100">
      </div>

      <div class="field">
        <label>نص الإعلان</label>
        <textarea id="announcementText"
          required maxlength="1000"></textarea>
      </div>

      <button class="btn" type="submit">
        إضافة الإعلان
      </button>

    </form>

    <h2>الإعلانات الحالية</h2>

    ${state.announcements.map((item, index) => `
      <div class="announcement-card">
        <h3>${escapeHTML(item.title)}</h3>
        <p>${escapeHTML(item.text)}</p>

        <button class="btn btn-danger"
          onclick="removeAnnouncement(${index})">
          حذف
        </button>
      </div>
    `).join("") || "<p>لا توجد إعلانات.</p>"}
  `);
}

function addAnnouncement(event) {
  event.preventDefault();

  const title = document.getElementById("announcementTitle")
    .value.trim();

  const text = document.getElementById("announcementText")
    .value.trim();

  if (!title || !text) {
    toast("أدخل عنوان الإعلان ونصه");
    return;
  }

  state.announcements.unshift({
    title,
    text,
    created_at: new Date().toISOString()
  });

  saveAnnouncements();
  render();

  toast("تم حفظ الإعلان على هذا الجهاز");
}

function removeAnnouncement(index) {
  if (!isOwner() && !hasPermission("announcement_manage")) {
    toast("ليس لديك صلاحية");
    return;
  }

  if (!confirm("هل تريد حذف هذا الإعلان؟")) return;

  state.announcements.splice(index, 1);

  saveAnnouncements();
  render();

  toast("تم حذف الإعلان");
}

/* =====================================
   تشغيل الصفحات
===================================== */

function render() {
  if (!app) return;

  const pages = {
    welcome: welcomePage,
    login: loginPage,
    register: registerPage,
    home: homePage,
    subjects: subjectsPage,
    subject: subjectPage,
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
    manageAnnouncements: manageAnnouncementsPage
  };

  const pageFunction = pages[state.page] || welcomePage;

  try {
    app.innerHTML = pageFunction();
  } catch (error) {
    console.error("Render error:", error);

    app.innerHTML = `
      <div class="form-wrap">
        <h2>حدث خطأ أثناء عرض الصفحة</h2>
        <p>أعد تحميل الموقع وحاول مرة أخرى.</p>
        <button class="btn" onclick="location.reload()">
          إعادة التحميل
        </button>
      </div>
    `;
  }
}

/* =====================================
   بداية تشغيل التطبيق
===================================== */

initializeApp();
