"use strict";

/* =====================================================
   رحلة البكالوريا | APP.JS
   Supabase Authentication + Profiles + Shared Announcements
===================================================== */

const APP_NAME = "رحلة البكالوريا";
const APP_SLOGAN = "رحلتك نحو التفوق تبدأ من هنا";

const db = window.supabaseClient;

const app = document.getElementById("app");

let state = {
  user: null,
  page: "welcome",
  grade: "",
  track: "",
  subject: null,
  lesson: null,
  announcements: [],
  sidebarOpen: false,
  authLoading: false,
  announcementLoading: false
};

let authSubscription = null;
let announcementSubscription = null;
let initializationStarted = false;

/* =====================================================
   المواد
===================================================== */

const subjects = [
  {
    id: 1,
    name: "اللغة العربية",
    icon: "📖",
    description: "النحو والبلاغة والأدب والقراءة"
  },
  {
    id: 2,
    name: "اللغة الإنجليزية",
    icon: "🌍",
    description: "شرح الوحدات والتدريبات"
  },
  {
    id: 3,
    name: "التاريخ",
    icon: "🏛️",
    description: "شرح الدروس والتحليل التاريخي"
  },
  {
    id: 4,
    name: "الجغرافيا",
    icon: "🌐",
    description: "المفاهيم والخرائط والتطبيقات"
  },
  {
    id: 5,
    name: "الرياضيات",
    icon: "📐",
    description: "القوانين والمسائل والتدريبات"
  },
  {
    id: 6,
    name: "الفيزياء",
    icon: "⚛️",
    description: "المفاهيم والمسائل العلمية"
  },
  {
    id: 7,
    name: "الكيمياء",
    icon: "🧪",
    description: "الدروس والتفاعلات والتطبيقات"
  },
  {
    id: 8,
    name: "الأحياء",
    icon: "🧬",
    description: "المفاهيم والرسومات العلمية"
  }
];

const demoLessons = [
  {
    id: 1,
    title: "مقدمة الدرس الأول",
    duration: "20 دقيقة"
  },
  {
    id: 2,
    title: "شرح المفاهيم الأساسية",
    duration: "35 دقيقة"
  },
  {
    id: 3,
    title: "تدريبات وتطبيقات",
    duration: "25 دقيقة"
  }
];

/* =====================================================
   أدوات عامة
===================================================== */

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function toast(message) {
  let element = document.getElementById("toast");

  if (!element) {
    element = document.createElement("div");
    element.id = "toast";
    element.className = "toast";
    document.body.appendChild(element);
  }

  element.textContent = message;
  element.classList.add("show");

  clearTimeout(toast.timer);

  toast.timer = setTimeout(() => {
    element.classList.remove("show");
  }, 3500);
}

function checkSupabase() {
  if (!db || !db.auth || !db.from) {
    throw new Error(
      "Supabase غير متصل. راجع supabase-config.js"
    );
  }
}

function roleName(role) {
  switch (role) {
    case "OWNER":
      return "المالك";

    case "ADMIN":
      return "مشرف";

    default:
      return "طالب";
  }
}

/* =====================================================
   المستخدم والصلاحيات
===================================================== */

function isOwner() {
  return state.user?.role === "OWNER";
}

function isAdmin() {
  return state.user?.role === "ADMIN";
}

function hasPermission(permission) {
  if (isOwner()) return true;

  if (!isAdmin()) return false;

  const permissions = state.user?.permissions;

  return Array.isArray(permissions) &&
    permissions.includes(permission);
}

/* =====================================================
   تحميل الملف الشخصي
===================================================== */

async function fetchProfile(authUser) {
  checkSupabase();

  const { data, error } = await db
    .from("profiles")
    .select("id,email,full_name,grade,role")
    .eq("id", authUser.id)
    .maybeSingle();

  if (error) {
    console.error("Profile loading error:", error);
    throw new Error("تعذر تحميل الملف الشخصي: " + error.message);
  }

  if (!data) {
    throw new Error(
      "حساب Auth موجود لكن لم يتم العثور على صفه في profiles."
    );
  }

  return {
    id: data.id,
    email: data.email || authUser.email || "",
    name: data.full_name || "طالب",
    grade: data.grade || "",
    role: data.role || "STUDENT",
    permissions: []
  };
}

/* =====================================================
   تسجيل الدخول
===================================================== */

async function login(event) {
  event.preventDefault();

  if (state.authLoading) return;

  const email =
    document.getElementById("loginEmail")?.value.trim();

  const password =
    document.getElementById("loginPassword")?.value;

  const button =
    document.getElementById("loginSubmit");

  state.authLoading = true;

  if (button) {
    button.disabled = true;
    button.textContent = "جارٍ الدخول...";
  }

  try {
    checkSupabase();

    const { data, error } = await db.auth.signInWithPassword({
      email,
      password
    });

    if (error) throw error;

    state.user = await fetchProfile(data.user);
    state.grade = state.user.grade;
    state.page = "home";

    await loadAnnouncements();
    subscribeAnnouncements();

    render();

    toast("تم تسجيل الدخول بنجاح");

  } catch (error) {
    console.error("Login failed:", error);
    toast(error.message || "فشل تسجيل الدخول");

  } finally {
    state.authLoading = false;

    const currentButton =
      document.getElementById("loginSubmit");

    if (currentButton) {
      currentButton.disabled = false;
      currentButton.textContent = "دخول";
    }
  }
}

/* =====================================================
   إنشاء حساب طالب
===================================================== */

async function registerStudent(event) {
  event.preventDefault();

  if (state.authLoading) return;

  const name =
    document.getElementById("regName")?.value.trim();

  const email =
    document.getElementById("regEmail")?.value.trim();

  const password =
    document.getElementById("regPassword")?.value;

  const grade =
    document.getElementById("regGrade")?.value;

  const button =
    document.getElementById("registerSubmit");

  if (!name || !email || !password || !grade) {
    toast("استكمل بيانات التسجيل");
    return;
  }

  if (password.length < 6) {
    toast("كلمة المرور يجب ألا تقل عن 6 أحرف");
    return;
  }

  state.authLoading = true;

  if (button) {
    button.disabled = true;
    button.textContent = "جارٍ إنشاء الحساب...";
  }

  try {
    checkSupabase();

    const { data, error } = await db.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: name,
          grade: grade
        }
      }
    });

    if (error) throw error;

    if (data.session && data.user) {
      state.user = await fetchProfile(data.user);
      state.grade = state.user.grade;
      state.page = "home";

      await loadAnnouncements();
      subscribeAnnouncements();

      render();

      toast("تم إنشاء الحساب");

    } else {
      state.user = null;
      state.page = "login";

      render();

      toast(
        "تم التسجيل. راجع بريدك الإلكتروني لتأكيد الحساب."
      );
    }

  } catch (error) {
    console.error("Registration failed:", error);
    toast(error.message || "تعذر إنشاء الحساب");

  } finally {
    state.authLoading = false;

    const currentButton =
      document.getElementById("registerSubmit");

    if (currentButton) {
      currentButton.disabled = false;
      currentButton.textContent = "إنشاء الحساب";
    }
  }
}

/* =====================================================
   تسجيل الخروج
===================================================== */

async function logout() {
  try {
    checkSupabase();

    const { error } = await db.auth.signOut();

    if (error) throw error;

    state.user = null;
    state.grade = "";
    state.announcements = [];
    state.page = "welcome";

    unsubscribeAnnouncements();

    render();

    toast("تم تسجيل الخروج");

  } catch (error) {
    console.error("Logout error:", error);
    toast(error.message || "تعذر تسجيل الخروج");
  }
}

/* =====================================================
   الإعلانات المشتركة
===================================================== */

async function loadAnnouncements() {
  if (!state.user) {
    state.announcements = [];
    return;
  }

  try {
    checkSupabase();

    const { data, error } = await db
      .from("announcements")
      .select("id,title,body,created_at,created_by")
      .order("created_at", { ascending: false });

    if (error) throw error;

    state.announcements = data || [];

  } catch (error) {
    console.error("Announcements load error:", error);
    toast("تعذر تحميل الإعلانات المشتركة");
  }
}

/* نشر إعلان */

async function addAnnouncement(event) {
  event.preventDefault();

  if (!isOwner()) {
    toast("النشر متاح للمالك فقط");
    return;
  }

  const title =
    document.getElementById("announcementTitle")?.value.trim();

  const body =
    document.getElementById("announcementBody")?.value.trim();

  if (!title || !body) {
    toast("اكتب عنوان الإعلان ومحتواه");
    return;
  }

  try {
    const { data: authData, error: authError } =
      await db.auth.getUser();

    if (authError) throw authError;

    if (!authData.user) {
      throw new Error("جلسة تسجيل الدخول انتهت");
    }

    const { error } = await db
      .from("announcements")
      .insert({
        title,
        body,
        created_by: authData.user.id
      });

    if (error) throw error;

    await loadAnnouncements();

    render();

    toast("تم نشر الإعلان لجميع الطلاب");

  } catch (error) {
    console.error("Announcement insert error:", error);
    toast(error.message || "تعذر نشر الإعلان");
  }
}

/* حذف إعلان */

async function removeAnnouncement(id) {
  if (!isOwner()) {
    toast("الحذف متاح للمالك فقط");
    return;
  }

  if (!id) {
    toast("معرف الإعلان غير صحيح");
    return;
  }

  try {
    const { error } = await db
      .from("announcements")
      .delete()
      .eq("id", id);

    if (error) throw error;

    await loadAnnouncements();

    render();

    toast("تم حذف الإعلان للجميع");

  } catch (error) {
    console.error("Announcement delete error:", error);
    toast(error.message || "تعذر حذف الإعلان");
  }
}

/* التحديث اللحظي */

function subscribeAnnouncements() {
  unsubscribeAnnouncements();

  if (!state.user || !db) return;

  announcementSubscription = db
    .channel("shared-announcements")
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "announcements"
      },
      async () => {
        await loadAnnouncements();
        render();
      }
    )
    .subscribe();
}

function unsubscribeAnnouncements() {
  if (announcementSubscription) {
    db.removeChannel(announcementSubscription);
    announcementSubscription = null;
  }
}

/* =====================================================
   التنقل
===================================================== */

function setPage(page) {
  if (!state.user &&
      !["welcome", "login", "register"].includes(page)) {
    state.page = "login";
    render();
    return;
  }

  if (
    ["admins", "manageStudents"].includes(page) &&
    !isOwner()
  ) {
    toast("هذه الصفحة للمالك فقط");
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

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function toggleSidebar() {
  state.sidebarOpen = !state.sidebarOpen;
  render();
}

/* =====================================================
   الواجهة
===================================================== */

function brand() {
  return `
    <div class="brand">
      <div class="brand-logo">🎓</div>
      <div>
        <h2>${APP_NAME}</h2>
        <small>${APP_SLOGAN}</small>
      </div>
    </div>
  `;
}

function header() {
  return `
    <header class="topbar">
      <button class="menu-btn" onclick="toggleSidebar()">☰</button>

      ${brand()}

      <div class="top-actions">
        ${
          state.user
            ? `
              <button onclick="setPage('notifications')">🔔</button>
              <button onclick="setPage('profile')">👤</button>
            `
            : `
              <button onclick="setPage('login')">دخول</button>
            `
        }
      </div>
    </header>
  `;
}

function navItem(page, icon, title) {
  return `
    <button
      class="nav-item ${state.page === page ? "active" : ""}"
      onclick="setPage('${page}')">
      <span>${icon}</span>
      <span>${title}</span>
    </button>
  `;
}

function sidebar() {
  if (!state.user) return "";

  return `
    <aside class="sidebar ${state.sidebarOpen ? "open" : ""}">
      <div class="sidebar-user">
        <div class="avatar">👤</div>
        <strong>${escapeHTML(state.user.name)}</strong>
        <small>${roleName(state.user.role)}</small>
      </div>

      <nav>
        ${navItem("home", "🏠", "الرئيسية")}
        ${navItem("subjects", "📚", "المواد")}
        ${navItem("exams", "📝", "الامتحانات")}
        ${navItem("library", "📂", "المكتبة")}
        ${navItem("progress", "📊", "تقدمي")}
        ${navItem("community", "💬", "المجتمع")}
        ${navItem("notifications", "🔔", "الإعلانات")}
        ${navItem("profile", "👤", "حسابي")}
        ${navItem("settings", "⚙️", "الإعدادات")}

        ${
          isOwner() ||
          hasPermission("announcement_manage")
            ? navItem(
                "manageAnnouncements",
                "📢",
                "إدارة الإعلانات"
              )
            : ""
        }

        ${
          isOwner()
            ? navItem("admins", "🛡️", "إدارة المشرفين") +
              navItem(
                "manageStudents",
                "👥",
                "إدارة الطلاب"
              )
            : ""
        }
      </nav>

      <button class="logout-btn" onclick="logout()">
        🚪 تسجيل الخروج
      </button>
    </aside>
  `;
}

function shell(content) {
  return `
    ${header()}
    ${sidebar()}
    <main class="main-content ${state.user ? "with-sidebar" : ""}">
      ${content}
    </main>
  `;
}

/* =====================================================
   الترحيب
===================================================== */

function welcomePage() {
  return `
    <section class="welcome-page">
      <div class="welcome-hero">
        <div class="hero-logo">🚀</div>

        <h1>
          أهلاً بك في
          <span>${APP_NAME}</span>
        </h1>

        <p>${APP_SLOGAN}</p>

        <div class="welcome-buttons">
          <button class="primary-btn" onclick="setPage('login')">
            تسجيل الدخول
          </button>

          <button class="secondary-btn" onclick="setPage('register')">
            إنشاء حساب
          </button>
        </div>
      </div>

      <div class="feature-grid">
        <article class="feature-card">
          <span>📚</span>
          <h3>المكتبة التعليمية</h3>
          <p>ملخصات ومواد تعليمية.</p>
        </article>

        <article class="feature-card">
          <span>📝</span>
          <h3>الاختبارات</h3>
          <p>تدرب واختبر مستواك.</p>
        </article>

        <article class="feature-card">
          <span>🎯</span>
          <h3>التفوق</h3>
          <p>خطوة جديدة نحو هدفك.</p>
        </article>
      </div>
    </section>
  `;
}

/* =====================================================
   تسجيل الدخول
===================================================== */

function loginPage() {
  return `
    <section class="auth-container">
      <div class="auth-card">
        ${brand()}

        <h2>تسجيل الدخول</h2>

        <form onsubmit="login(event)">
          <label for="loginEmail">البريد الإلكتروني</label>
          <input
            id="loginEmail"
            type="email"
            autocomplete="email"
            required
          >

          <label for="loginPassword">كلمة المرور</label>
          <input
            id="loginPassword"
            type="password"
            autocomplete="current-password"
            required
          >

          <button id="loginSubmit" class="primary-btn" type="submit">
            دخول
          </button>
        </form>

        <p>
          ليس لديك حساب؟
          <button onclick="setPage('register')">
            إنشاء حساب
          </button>
        </p>
      </div>
    </section>
  `;
}

/* =====================================================
   إنشاء حساب
===================================================== */

function registerPage() {
  return `
    <section class="auth-container">
      <div class="auth-card">
        ${brand()}

        <h2>إنشاء حساب طالب</h2>

        <form onsubmit="registerStudent(event)">
          <label for="regName">الاسم الكامل</label>
          <input id="regName" required maxlength="100">

          <label for="regEmail">البريد الإلكتروني</label>
          <input id="regEmail" type="email" required>

          <label for="regPassword">كلمة المرور</label>
          <input
            id="regPassword"
            type="password"
            minlength="6"
            required
          >

          <label for="regGrade">الصف الدراسي</label>
          <select id="regGrade" required>
            <option value="">اختر الصف</option>
            <option value="أولى بكالوريا">أولى بكالوريا</option>
            <option value="تانية بكالوريا">تانية بكالوريا</option>
            <option value="تالتة ثانوي">تالتة ثانوي</option>
          </select>

          <button
            id="registerSubmit"
            class="primary-btn"
            type="submit">
            إنشاء الحساب
          </button>
        </form>

        <p>
          لديك حساب؟
          <button onclick="setPage('login')">
            تسجيل الدخول
          </button>
        </p>
      </div>
    </section>
  `;
}

/* =====================================================
   الرئيسية
===================================================== */

function homePage() {
  return `
    <section class="page">
      <div class="welcome-banner">
        <h1>أهلاً ${escapeHTML(state.user.name)} 👋</h1>
        <p>أهلاً بك في رحلتك نحو التفوق.</p>
      </div>

      <div class="stats-grid">
        <div class="stat-card">
          <span>📚</span>
          <strong>${subjects.length}</strong>
          <small>مواد</small>
        </div>

        <div class="stat-card">
          <span>🎯</span>
          <strong>0%</strong>
          <small>إنجاز</small>
        </div>

        <div class="stat-card">
          <span>📝</span>
          <strong>0</strong>
          <small>اختبارات</small>
        </div>
      </div>

      <h2>المواد الدراسية</h2>

      <div class="subject-grid">
        ${subjects.map(subject => `
          <article class="subject-card"
            onclick="openSubject(${subject.id})">
            <span>${subject.icon}</span>
            <h3>${escapeHTML(subject.name)}</h3>
            <p>${escapeHTML(subject.description)}</p>
          </article>
        `).join("")}
      </div>

      <h2>📢 أحدث الإعلانات</h2>

      ${announcementCards(3)}
    </section>
  `;
}

/* =====================================================
   بطاقات الإعلانات
===================================================== */

function announcementCards(limit = 0) {
  const items = limit
    ? state.announcements.slice(0, limit)
    : state.announcements;

  if (!items.length) {
    return `
      <div class="empty-state">
        لا توجد إعلانات حالياً.
      </div>
    `;
  }

  return items.map(item => `
    <article class="announcement-card">
      <h3>${escapeHTML(item.title)}</h3>
      <p>${escapeHTML(item.body)}</p>

      <small>
        ${item.created_at
          ? new Date(item.created_at).toLocaleString("ar-EG")
          : ""}
      </small>
    </article>
  `).join("");
}

/* =====================================================
   المواد
===================================================== */

function subjectsPage() {
  return `
    <section class="page">
      <h1>📚 المواد الدراسية</h1>

      <div class="subject-grid">
        ${subjects.map(subject => `
          <article class="subject-card"
            onclick="openSubject(${subject.id})">
            <span>${subject.icon}</span>
            <h3>${escapeHTML(subject.name)}</h3>
            <p>${escapeHTML(subject.description)}</p>
          </article>
        `).join("")}
      </div>
    </section>
  `;
}

function openSubject(id) {
  state.subject = subjects.find(subject => subject.id === id);

  if (!state.subject) {
    toast("المادة غير موجودة");
    return;
  }

  setPage("subject");
}

function subjectPage() {
  if (!state.subject) {
    return `
      <section class="page">
        <p>اختر مادة أولاً.</p>
        <button onclick="setPage('subjects')">المواد</button>
      </section>
    `;
  }

  return `
    <section class="page">
      <button onclick="setPage('subjects')">← رجوع</button>

      <h1>
        ${state.subject.icon}
        ${escapeHTML(state.subject.name)}
      </h1>

      <div class="lesson-list">
        ${demoLessons.map(lesson => `
          <article class="lesson-card">
            <h3>${escapeHTML(lesson.title)}</h3>
            <small>${escapeHTML(lesson.duration)}</small>

            <button onclick="openLesson(${lesson.id})">
              فتح الدرس
            </button>
          </article>
        `).join("")}
      </div>

      <div class="notice-card">
        الدروس الحالية تجريبية حتى يتم ربط محتوى المنهج.
      </div>
    </section>
  `;
}

function openLesson(id) {
  state.lesson = demoLessons.find(lesson => lesson.id === id);

  if (!state.lesson) {
    toast("الدرس غير موجود");
    return;
  }

  setPage("lesson");
}

function lessonPage() {
  if (!state.lesson) {
    return `<section class="page">لم يتم اختيار درس.</section>`;
  }

  return `
    <section class="page">
      <button onclick="setPage('subject')">← العودة</button>

      <h1>${escapeHTML(state.lesson.title)}</h1>

      <p>مدة الدرس: ${escapeHTML(state.lesson.duration)}</p>

      <div class="notice-card">
        سيتم إضافة الفيديو والملخص والملفات والأسئلة.
      </div>
    </section>
  `;
}

/* =====================================================
   الامتحانات
===================================================== */

function examsPage() {
  return `
    <section class="page">
      <h1>📝 الامتحانات</h1>

      <div class="feature-grid">
        <article class="feature-card">
          <h3>اختبار سريع</h3>
          <p>تدريب قصير.</p>
          <button onclick="toast('سيتم تفعيل الاختبارات لاحقاً')">
            ابدأ
          </button>
        </article>

        <article class="feature-card">
          <h3>امتحان شامل</h3>
          <p>اختبر مستواك.</p>
          <button onclick="toast('سيتم تفعيل الامتحانات لاحقاً')">
            ابدأ
          </button>
        </article>
      </div>
    </section>
  `;
}

/* =====================================================
   المكتبة
===================================================== */

function libraryPage() {
  return `
    <section class="page">
      <h1>📂 المكتبة</h1>
      <div class="empty-state">
        سيتم ربط ملفات PDF والمذكرات التعليمية.
      </div>
    </section>
  `;
}

/* =====================================================
   التقدم
===================================================== */

function progressPage() {
  return `
    <section class="page">
      <h1>📊 تقدمي الدراسي</h1>

      <div class="stats-grid">
        <div class="stat-card">
          <strong>0%</strong>
          <small>الإنجاز</small>
        </div>

        <div class="stat-card">
          <strong>0</strong>
          <small>الدروس المكتملة</small>
        </div>

        <div class="stat-card">
          <strong>0</strong>
          <small>الاختبارات</small>
        </div>
      </div>
    </section>
  `;
}

/* =====================================================
   المجتمع
===================================================== */

function communityPage() {
  return `
    <section class="page">
      <h1>💬 المجتمع</h1>
      <div class="empty-state">
        سيتم تفعيل المجموعات والدردشة لاحقاً.
      </div>
    </section>
  `;
}

/* =====================================================
   الإشعارات
===================================================== */

function notificationsPage() {
  return `
    <section class="page">
      <h1>🔔 الإعلانات المشتركة</h1>
      ${announcementCards()}
    </section>
  `;
}

/* =====================================================
   الملف الشخصي
===================================================== */

function profilePage() {
  return `
    <section class="page">
      <h1>👤 الملف الشخصي</h1>

      <article class="profile-card">
        <h2>${escapeHTML(state.user.name)}</h2>
        <p>${escapeHTML(state.user.email)}</p>

        <p>
          الدور:
          ${escapeHTML(roleName(state.user.role))}
        </p>

        <p>
          الصف:
          ${escapeHTML(state.user.grade)}
        </p>

        <button onclick="logout()">تسجيل الخروج</button>
      </article>
    </section>
  `;
}

/* =====================================================
   الإعدادات
===================================================== */

function settingsPage() {
  return `
    <section class="page">
      <h1>⚙️ الإعدادات</h1>

      <button onclick="setPage('profile')">
        الملف الشخصي
      </button>

      <button onclick="logout()">
        تسجيل الخروج
      </button>
    </section>
  `;
}

/* =====================================================
   إدارة الإعلانات
===================================================== */

function manageAnnouncementsPage() {
  if (!isOwner()) {
    return `<section class="page">غير مسموح.</section>`;
  }

  return `
    <section class="page">
      <h1>📢 إدارة الإعلانات المشتركة</h1>

      <form onsubmit="addAnnouncement(event)">
        <label>عنوان الإعلان</label>
        <input id="announcementTitle" required maxlength="120">

        <label>محتوى الإعلان</label>
        <textarea
          id="announcementBody"
          required
          maxlength="3000"></textarea>

        <button class="primary-btn" type="submit">
          نشر الإعلان للجميع
        </button>
      </form>

      <h2>الإعلانات المنشورة</h2>

      ${
        state.announcements.length
          ? state.announcements.map(item => `
              <article class="announcement-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.body)}</p>

                <button
                  class="danger-btn"
                  onclick="removeAnnouncement('${item.id}')">
                  حذف الإعلان
                </button>
              </article>
            `).join("")
          : `<div class="empty-state">لا توجد إعلانات.</div>`
      }
    </section>
  `;
}

/* =====================================================
   إدارة المشرفين
===================================================== */

function adminsPage() {
  if (!isOwner()) {
    return `<section class="page">المالك فقط.</section>`;
  }

  return `
    <section class="page">
      <h1>🛡️ إدارة المشرفين</h1>

      <div class="notice-card">
        إنشاء المشرفين وتعديل الصلاحيات يحتاج إلى
        Edge Function آمنة. لن نمنح صلاحيات إدارية
        من كود المتصفح.
      </div>
    </section>
  `;
}

/* =====================================================
   إدارة الطلاب
===================================================== */

function manageStudentsPage() {
  if (!isOwner()) {
    return `<section class="page">المالك فقط.</section>`;
  }

  return `
    <section class="page">
      <h1>👥 إدارة الطلاب</h1>

      <div class="notice-card">
        سيتم ربط إدارة الطلاب باستعلامات آمنة من قاعدة البيانات.
      </div>
    </section>
  `;
}

/* =====================================================
   لوحة الإدارة
===================================================== */

function adminPage() {
  if (!isOwner() && !isAdmin()) {
    return `<section class="page">غير مسموح.</section>`;
  }

  return `
    <section class="page">
      <h1>🛡️ لوحة الإدارة</h1>

      ${
        isOwner()
          ? `
            <button onclick="setPage('admins')">إدارة المشرفين</button>
            <button onclick="setPage('manageStudents')">إدارة الطلاب</button>
            <button onclick="setPage('manageAnnouncements')">الإعلانات</button>
          `
          : ""
      }
    </section>
  `;
}

/* =====================================================
   Render
===================================================== */

function render() {
  if (!app) {
    console.error("عنصر #app غير موجود في HTML");
    return;
  }

  let content;

  switch (state.page) {
    case "welcome":
      content = welcomePage();
      break;

    case "login":
      content = loginPage();
      break;

    case "register":
      content = registerPage();
      break;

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
      state.page = state.user ? "home" : "welcome";
      content = state.user ? homePage() : welcomePage();
  }

  app.innerHTML = shell(content);
}

/* =====================================================
   Auth Listener
===================================================== */

function setupAuthListener() {
  if (authSubscription) return;

  const { data } = db.auth.onAuthStateChange(
    (event, session) => {
      setTimeout(async () => {
        try {
          if (event === "SIGNED_OUT") {
            state.user = null;
            state.grade = "";
            state.announcements = [];
            state.page = "welcome";

            unsubscribeAnnouncements();
            render();
            return;
          }

          if (session?.user) {
            state.user = await fetchProfile(session.user);
            state.grade = state.user.grade;

            if (
              ["SIGNED_IN", "INITIAL_SESSION"].includes(event) &&
              ["welcome", "login", "register"].includes(state.page)
            ) {
              state.page = "home";
            }

            await loadAnnouncements();
            subscribeAnnouncements();

            render();
          }
        } catch (error) {
          console.error("Auth listener error:", error);
        }
      }, 0);
    }
  );

  authSubscription = data.subscription;
}

/* =====================================================
   Initialization
===================================================== */

async function initializeApp() {
  if (initializationStarted) return;
  initializationStarted = true;

  try {
    checkSupabase();

    const { data, error } = await db.auth.getSession();

    if (error) throw error;

    if (data.session?.user) {
      state.user = await fetchProfile(data.session.user);
      state.grade = state.user.grade;
      state.page = "home";

      await loadAnnouncements();
      subscribeAnnouncements();

    } else {
      state.user = null;
      state.page = "welcome";
    }

    render();

    setupAuthListener();

  } catch (error) {
    console.error("App initialization error:", error);

    state.user = null;
    state.page = "welcome";

    render();

    toast(error.message || "تعذر بدء المنصة");
  }
}

/* =====================================================
   Start
===================================================== */

initializeApp();
