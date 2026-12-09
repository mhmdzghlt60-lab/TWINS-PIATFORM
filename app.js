const OWNER_EMAIL = 'mhmdzghlt60@gmail.com';
let isLoginMode = true;
let isOwner = false;

// 1. التحقق من حالة المستخدم وصلاحية المالك عند فتح أي صفحة
async function initAuth() {
  const { data: { user } } = await _supabase.auth.getUser();
  const isAdminPage = window.location.pathname.includes('admin.html');

  if (!user) {
    if (isAdminPage) window.location.href = 'login.html';
    updateHeaderUI(null, false);
    loadSubjects();
    return;
  }

  const { data: profile } = await _supabase.from('profiles').select('*').eq('id', user.id).single();
  isOwner = (user.email.toLowerCase() === OWNER_EMAIL) || (profile && profile.role === 'admin');

  if (isAdminPage && !isOwner) {
    alert('غير مسموح بالدخول: هذه الصفحة للمالك فقط');
    window.location.href = 'index.html';
    return;
  }

  updateHeaderUI(profile?.full_name || user.email, isOwner);
  if (isAdminPage) loadAdminSubjects();
  else loadSubjects();
}

// 2. تحديث أزرار الشريط العلوي (إخفاء زر المالك عن الطلاب)
function updateHeaderUI(userName, ownerStatus) {
  const nav = document.getElementById('nav-actions');
  if (!nav) return;

  if (!userName) {
    nav.innerHTML = `<a href="login.html" class="btn">تسجيل الدخول</a>`;
  } else {
    nav.innerHTML = `
      <span style="font-size:14px; color:#94a3b8;">أهلاً، <strong style="color:#fff;">${userName}</strong></span>
      ${ownerStatus ? `<a href="admin.html" class="btn btn-admin">👑 لوحة المالك</a>` : ''}
      <button class="btn btn-outline" onclick="logout()">خروج</button>
    `;
  }
}

// 3. دوال صفحة تسجيل الدخول (login.html)
function toggleAuthMode() {
  isLoginMode = !isLoginMode;
  document.getElementById('auth-title').innerText = isLoginMode ? 'تسجيل الدخول' : 'إنشاء حساب طالب جديد';
  document.getElementById('auth-btn').innerText = isLoginMode ? 'دخول' : 'تسجيل';
  document.getElementById('auth-switch').innerText = isLoginMode ? 'ليس لديك حساب؟ أنشئ حساباً جديداً' : 'لديك حساب بالفعل؟ سجل دخولك';
  document.getElementById('auth-name').style.display = isLoginMode ? 'none' : 'block';
}

async function handleAuth() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value;
  const fullName = document.getElementById('auth-name').value.trim();
  if (!email || !password) return alert('أدخل البريد الإلكتروني وكلمة المرور');

  if (isLoginMode) {
    const { data, error } = await _supabase.auth.signInWithPassword({ email, password });
    if (error) return alert('خطأ في الدخول: ' + error.message);
    window.location.href = (data.user.email.toLowerCase() === OWNER_EMAIL) ? 'admin.html' : 'index.html';
  } else {
    const { error } = await _supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });
    if (error) return alert('خطأ: ' + error.message);
    alert('تم إنشاء الحساب بنجاح! سجل دخولك الآن.');
    toggleAuthMode();
  }
}

async function logout() {
  await _supabase.auth.signOut();
  window.location.href = 'index.html';
}

// 4. دوال لوحة المالك (admin.html)
async function loadAdminSubjects() {
  const sel = document.getElementById('admin-subjects-select');
  if (!sel) return;
  const { data } = await _supabase.from('subjects').select('*');
  sel.innerHTML = '<option value="">اختر المادة...</option>';
  if (data) data.forEach(s => sel.innerHTML += `<option value="${s.id}">${s.title}</option>`);
}

async function addSubject() {
  if (!isOwner) return;
  const title = document.getElementById('sub-title').value.trim();
  const description = document.getElementById('sub-desc').value.trim();
  if (!title) return alert('اكتب اسم المادة');
  const { error } = await _supabase.from('subjects').insert([{ title, description }]);
  if (error) return alert('خطأ: ' + error.message);
  alert('تمت إضافة المادة بنجاح!');
  document.getElementById('sub-title').value = '';
  document.getElementById('sub-desc').value = '';
  loadAdminSubjects();
}

async function addLesson() {
  if (!isOwner) return;
  const subject_id = document.getElementById('admin-subjects-select').value;
  const title = document.getElementById('lesson-title').value.trim();
  const video_url = document.getElementById('lesson-video').value.trim();
  const fileInput = document.getElementById('lesson-file');
  let pdf_url = document.getElementById('lesson-pdf-url').value.trim();
  if (!subject_id || !title) return alert('اختر المادة واكتب عنوان الدرس');

  const btn = document.getElementById('publish-btn');
  btn.innerText = 'جاري الرفع...'; btn.disabled = true;

  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    const safeName = `${Date.now()}.${file.name.split('.').pop()}`;
    const { error: upErr } = await _supabase.storage.from('materials').upload(safeName, file);
    if (upErr) { btn.innerText = 'نشر الدرس'; btn.disabled = false; return alert('خطأ رفع الملف: ' + upErr.message); }
    pdf_url = _supabase.storage.from('materials').getPublicUrl(safeName).data.publicUrl;
  }

  const { error } = await _supabase.from('lessons').insert([{ subject_id, title, video_url, pdf_url }]);
  btn.innerText = 'نشر الدرس'; btn.disabled = false;
  if (error) return alert('خطأ: ' + error.message);
  alert('تم نشر الدرس بنجاح!');
  document.getElementById('lesson-title').value = '';
  fileInput.value = '';
}

async function deleteSubject(id) {
  if (!isOwner || !confirm('حذف المادة وجميع دروسها؟')) return;
  await _supabase.from('subjects').delete().eq('id', id);
  loadSubjects();
}

async function deleteLesson(id) {
  if (!isOwner || !confirm('حذف الدرس؟')) return;
  await _supabase.from('lessons').delete().eq('id', id);
  loadSubjects();
}

// 5. عرض المواد والدروس في الصفحة الرئيسية (index.html)
async function loadSubjects() {
  const grid = document.getElementById('subjects-grid');
  if (!grid) return;

  const { data, error } = await _supabase.from('subjects').select('*, lessons(*)');
  if (error) return grid.innerHTML = `<p style="color:#ef4444; text-align:center;">خطأ: ${error.message}</p>`;
  if (!data || data.length === 0) return grid.innerHTML = `<p style="color:#94a3b8; text-align:center; grid-column:1/-1;">لا توجد مواد مضافة بعد.</p>`;

  grid.innerHTML = data.map(sub => `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <h3>${sub.title}</h3>
        ${isOwner ? `<button class="btn btn-danger" onclick="deleteSubject(${sub.id})">حذف</button>` : ''}
      </div>
      <p style="color:#94a3b8; font-size:14px; margin-bottom:12px;">${sub.description || ''}</p>
      ${(sub.lessons || []).map(l => `
        <div class="lesson-item">
          <span>📖 ${l.title}</span>
          <div class="lesson-links">
            ${l.video_url ? `<a href="${l.video_url}" target="_blank" class="link-video">▶ فيديو</a>` : ''}
            ${l.pdf_url ? `<a href="${l.pdf_url}" target="_blank" class="link-pdf">📄 ملف</a>` : ''}
            ${isOwner ? `<button class="btn btn-danger" onclick="deleteLesson(${l.id})">✕</button>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

initAuth();
