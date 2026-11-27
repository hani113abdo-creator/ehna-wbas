# إحنا وبس ❤️

ألعاب أونلاين لشخصين (بلياردو، دومينو، تخمين، فلوس) — PWA بتشتغل على الموبايل، والداتا على Supabase.

## التشغيل محلياً
```bash
python3 -m http.server 8000
# افتح http://localhost:8000
```

## الاختبارات
```bash
node feloos-tests.js
```

## النشر
كل push على `main` بيشغّل الاختبارات وبعدين ينشر على GitHub Pages تلقائياً
(Settings → Pages → Source: **GitHub Actions**).

## تسجيل الدخول بـ Google (Supabase)
1. **Google Cloud Console** → APIs & Services → Credentials → Create OAuth client ID (Web application).
   - Authorized redirect URI: `https://nllnozawiarxmyvydenw.supabase.co/auth/v1/callback`
2. **Supabase** → Authentication → Providers → **Google** → فعّله وحط Client ID و Client Secret.
3. **Supabase** → Authentication → URL Configuration:
   - Site URL: رابط GitHub Pages بتاعك (`https://USERNAME.github.io/REPO/`)
   - Redirect URLs: نفس الرابط ده (وضيف `http://localhost:8000/` للتجربة المحلية).
4. **Supabase** → SQL Editor → شغّل `google-login-and-email-friends.sql` (بيفعّل إضافة صاحب بإيميله).
