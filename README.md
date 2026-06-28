# نواة · Nawah

منصّة تعليم برمجي عربية (RTL) + حاضنة مواهب — تطبيق React موصول بالكامل بـ API حقيقي (لا بيانات وهمية).
An Arabic, RTL coding-education platform & talent incubator. React SPA wired end-to-end to a live API.

## الميزات · Features

- **أدوار منفصلة:** طالب · موجّه · شركة · أدمن — كل دور يهبط في لوحته فقط حسب حسابه.
- **تعلّم:** مسارات → وحدات → دروس (فيديو + تمارين كود في بيئة معزولة) · تحديات · هاكاثونات · لوحة صدارة.
- **تأليف المحتوى:** بناء مسار (وحدات/دروس/اختبارات + رفع فيديو) → إرسال للموافقة → نشر الأدمن.
- **مجتمع · متجر/اشتراكات · ملف وشهادات · بحث ⌘K · إشعارات لحظية (WS) · مساعد AI (SSE).**
- مصادقة بـ refresh token + بوابة (لا وصول دون تسجيل دخول) · صلاحيات · توجيه URL نظيف + breadcrumbs · استجابة للجوال · a11y.

## البنية · Architecture (`nawah-dashboard/src`)

```
app/        طبقة التركيب: providers · RoleRouter · routing · layouts/
shared/     api (client·hooks·types·modules) · ui (نظام التصميم) · lib · config · styles
features/   النطاقات: auth · dashboard · learning · challenges · community · store · profile
            mentor · enterprise · admin · authoring
```

البنية بطبقات **app / shared / features** مع alias `@/` للاستيراد. عميل API مكتوب بـ TypeScript + TanStack Query
(401 → refresh single-flight → retry · أخطاء RFC 7807 بأكواد · cursor pagination · WS/SSE).

## التشغيل · Run

```bash
cd nawah-dashboard
npm install
cp .env.example .env.local        # عدّل VITE_API_BASE_URL عند الحاجة
npm run dev                       # http://localhost:5173
```

أوامر أخرى: `npm run build` · `npm run preview` · `npm test` (Vitest) · `npm run typecheck`.

> ملاحظة CORS للتطوير: الـ backend يجب أن يسمح بـ `http://localhost:5173` مع `AllowCredentials`.
> الجلسة عبر دومين مختلف لا تستمرّ بعد إعادة التحميل (كوكي `SameSite=strict`) — استخدم نفس النطاق أو proxy للإنتاج.

## النشر · Deployment (Vercel)

التطبيق في المجلد الفرعي `nawah-dashboard/`، و [`vercel.json`](vercel.json) في الجذر يتكفّل بكل شيء:
يبني من المجلد الفرعي (`outputDirectory: nawah-dashboard/dist`) ويضيف **SPA fallback** (`/* → /index.html`)
حتى لا يظهر خطأ 404 عند تحديث المسارات (`/paths`, `/dashboard`…). لا حاجة لتغيير إعدادات Vercel.

**مهم — CORS:** الواجهة المنشورة تعمل من نطاق Vercel (مثل `https://nawahapp.vercel.app`)، فيجب أن يُضيف الـ backend
هذا النطاق إلى قائمة `AllowedOrigins` مع `AllowCredentials = true` (حالياً يسمح بـ `http://localhost:5173` فقط)،
وإلا سيُحجب تسجيل الدخول وكل النداءات. غيّر رابط الـ API عبر متغيّر بيئة `VITE_API_BASE_URL` في Vercel أو عبر
[`nawah-dashboard/.env.production`](nawah-dashboard/.env.production).

> الكوكي عبر نطاقين مختلفين (`SameSite=strict`) لا يستمرّ بعد إعادة التحميل — للإنتاج استضِف الواجهة والـ backend
> على نفس النطاق الأساسي، أو فعّل `SameSite=None; Secure`.

## توثيق · Docs

- [`BACKEND_API_REQUIREMENTS.md`](BACKEND_API_REQUIREMENTS.md) — العقد الكامل لما تحتاجه الواجهة من الـ backend (مصدره `src/api`).
- [`BACKEND_REQUIREMENTS.md`](BACKEND_REQUIREMENTS.md) — مرجع تاريخي (قديم).

## حسابات تجربة (Dev) · Demo accounts

كلمة المرور `Passw0rd!`: `sara@nawah.dev` (طالب) · `mentor@nawah.dev` · `talent@misar.dev` (شركة) · `admin@nawah.dev` (أدمن).

## مجلّد `design/`
`design/index.html` · `landing.html` · `main.html` تصاميم أصلية (Claude Design handoff) — تطبيق React في
`nawah-dashboard/` هو النسخة المعتمدة منها. نُقلت خارج الجذر كي لا يخدمها Vercel بدل التطبيق.
