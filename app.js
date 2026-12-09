const SUPABASE_URL = 'https://supabase.co';
const SUPABASE_KEY = 'sb_publishable_ZH-uyDW-6jkcb-E173Gajw_LcOyCB-A';
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let isLogin = true;
let isCurrentUserAdmin = false;

function showToast(msg, isError = false) {
  const toast = document.getElementById('toast');
  toast.innerText = msg;
  toast.style.background = isError ? '#ef4444' : '#10b981';
  toast.style.color = isError ? '#fff' : '#07110e';
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 3500);
}

function openModal(id) { document.getElementById(id).style.display = 'flex'; }
function closeModal(id) { document.getElementById(id).style.display = 'none'; }

function switchAuthMode() {
  isLogin = !isLogin;
  document.getElementById('auth-title').innerText = isLogin ? 'تسجيل الدخول' : 'إنشاء حساب طالب جديد';
  document.getElementById('auth-btn').innerText = isLogin ? 'دخول' : 'تسجيل';
  document.getElementById('auth-switch').innerText = isLogin ? 'ليس لديك حساب؟ أنشئ حساب طالب جديد' : 'لديك حساب بالفعل؟ سجل دخولك';
  document.getElementById('auth-name').style.display = isLogin ? 'none' : 'block';
}

async function handleAuth() {
  const email = document.getElementById('auth-email').value.trim();
  const password = document.getElementById('auth-pass').value;
  const fullName = document.getElementById('auth-name').value.trim();

  if (!email || !password) { showToast('أدخل البريد الإلكتروني وكلمة المرور', true); return; }

  if (isLogin) {
    const { error } = await _supabase.auth.signInWithPassword({ email, password });
    if (error) { showToast('خطأ في الدخول: ' + error.message, true); return; }
    closeModal('auth-modal');
    showToast('تم تسجيل الدخول بنجاح');
    await checkUserSession();
    await loadSubjects();
  } else {
    const { error } = await _supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } }
    });
    if (error) { showToast('خطأ: ' + error.message, true); return; }
    showToast('تم إنشاء الحساب! يمكنك تسجيل الدخول الآن');
    switchAuthMode();
  }
}

async function checkUserSession() {
  const { data: { user } } = await _supabase.auth.getUser();
  const nav = document.getElementById('nav-actions');
  isCurrentUserAdmin = false;

  if (!user) {
    nav.innerHTML = `<button class="btn" onclick="openModal('auth-modal')">تسجيل الدخول</button>`;
    return;
  }

  const { data: profile } = await _supabase.from('profiles').select('*').eq('id', user.id).single();
  
  if (profile && profile.role === 'admin') {
    isCurrentUserAdmin = true;
  }

  nav.innerHTML = `
    <span style="font-size:14px; color:#d1d5db;">مرحباً، <strong>${profile?.full_name || 'طالب'}</strong></span>
    ${isCurrentUserAdmin ? `<button class="btn btn-admin" onclick="openAdminPanel()">👑 لوحة المالك</button>` : ''}
    <button class="btn btn-outline" onclick="logout()">خروج</button>
  `;
}

async function logout() {
  await _supabase.auth.signOut();
  isCurrentUserAdmin = false;
  showToast('تم تسجيل الخروج');
  await checkUserSession();
  await loadSubjects();
}

async function openAdminPanel() {
  if (!isCurrentUserAdmin) return;
  openModal('admin-modal');
  const { data } = await _supabase.from('subjects').select('*').order('created_at', { ascending: true });
  const select = document.getElementById('admin-subjects-select');
  select.innerHTML = '<option value="">اختر المادة...</option>';
  if (data) {
    data.forEach(sub => {
      select.innerHTML += `<option value="${sub.id}">${sub.title}</option>`;
    });
  }
}

async function addSubject() {
  if (!isCurrentUserAdmin) return;
  const title = document.getElementById('sub-title').value.trim();
  const description = document.getElementById('sub-desc').value.trim();
  if (!title) { showToast('اكتب اسم المادة أولاً', true); return; }

  const { error } = await _supabase.from('subjects').insert([{ title, description }]);
  if (error) { showToast('خطأ: ' + error.message, true); return; }

  showToast('تمت إضافة المادة بنجاح');
  document.getElementById('sub-title').value = '';
  document.getElementById('sub-desc').value = '';
  openAdminPanel();
  loadSubjects();
}

async function deleteSubject(id) {
  if (!isCurrentUserAdmin || !confirm('هل أنت متأكد من حذف هذه المادة وجميع دروسها؟')) return;
  const { error } = await _supabase.from('subjects').delete().eq('id', id);
  if (error) { showToast('خطأ في الحذف: ' + error.message, true); return; }
  showToast('تم حذف المادة');
  loadSubjects();
}

async function addLesson() {
  if (!isCurrentUserAdmin) return;
  const subject_id = document.getElementById('admin-subjects-select').value;
  const title = document.getElementById('lesson-title').value.trim();
  const video_url = document.getElementById('lesson-video').value.trim();
  const fileInput = document.getElementById('lesson-file');
  let pdf_url = document.getElementById('lesson-pdf-url').value.trim();

  if (!subject_id || !title) { showToast('اختر المادة واكتب عنوان الدرس', true); return; }

  const btn = document.getElementById('publish-btn');
  btn.innerText = 'جاري الرفع والنشر...';
  btn.disabled = true;

  if (fileInput.files.length > 0) {
    const file = fileInput.files[0];
    const ext = file.name.split('.').pop();
    const safeName = `${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${ext}`;

    const { error: uploadError } = await _supabase.storage.from('materials').upload(safeName, file);
    if (uploadError) {
      showToast('فشل رفع الملف: ' + uploadError.message, true);
      btn.innerText = 'نشر الدرس';
      btn.disabled = false;
      return;
    }

    const { data: urlData } = _supabase.storage.from('materials').getPublicUrl(safeName);
    pdf_url = urlData.publicUrl;
  }

  const { error } = await _supabase.from('lessons').insert([{ subject_id, title, video_url, pdf_url }]);
  btn.innerText = 'نشر الدرس';
  btn.disabled = false;

  if (error) { showToast('خطأ في نشر الدرس: ' + error.message, true); return; }

  showToast('تم نشر الدرس بنجاح!');
  document.getElementById('lesson-title').value = '';
  document.getElementById('lesson-video').value = '';
  document.getElementById('lesson-pdf-url').value = '';
  fileInput.value = '';
  loadSubjects();
}

async function deleteLesson(id) {
  if (!isCurrentUserAdmin || !confirm('حذف هذا الدرس؟')) return;
  const { error } = await _supabase.from('lessons').delete().eq('id', id);
  if (error) { showToast('خطأ: ' + error.message, true); return; }
  showToast('تم حذف الدرس');
  loadSubjects();
}

async function loadSubjects() {
  const grid = document.getElementById('subjects-grid');
  const { data: subjects, error } = await _supabase
    .from('subjects')
    .select('*, lessons(*)')
    .order('created_at', { ascending: true });

  if (error) {
    grid.innerHTML = `<p style="text-align:center; grid-column:1/-1; color:#ef4444;">حدث خطأ في تحميل البيانات</p>`;
    return;
  }

  if (!subjects || subjects.length === 0) {
    grid.innerHTML = `<p style="text-align:center; grid-column:1/-1; color:#9ca3af;">لم يتم إضافة مواد دراسية بعد.</p>`;
    return;
  }

  grid.innerHTML = subjects.map(sub => `
    <div class="card">
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <h3>${sub.title}</h3>
          ${isCurrentUserAdmin ? `<button class="btn btn-danger" onclick="deleteSubject(${sub.id})">حذف المادة</button>` : ''}
        </div>
        <p>${sub.description || ''}</p>
        
        <div style="margin-top: 12px;">
          ${sub.lessons && sub.lessons.length > 0 ? sub.lessons.map(l => `
            <div class="lesson-item">
              <span style="font-size:14px;">📖 ${l.title}</span>
              <div class="lesson-links" style="display:flex; align-items:center;">
                ${l.video_url ? `<a href="${l.video_url}" target="_blank" class="link-video">▶ فيديو</a>` : ''}
                ${l.pdf_url ? `<a href="${l.pdf_url}" target="_blank" class="link-pdf">📄 ملف</a>` : ''}
                ${isCurrentUserAdmin ? `<button class="btn btn-danger" style="margin-right:5px;" onclick="deleteLesson(${l.id})">✕</button>` : ''}
              </div>
            </div>
          `).join('') : `<p style="font-size:12px; color:#6b7280;">لا توجد دروس مضافة في هذه المادة بعد.</p>`}
        </div>
      </div>
    </div>
  `).join('');
}

(async function init() {
  await checkUserSession();
  await loadSubjects();
})();
