# PRD — Cartel Processing (FiveM QBCore Resource)

## Original Problem Statement
نظام معالجة قنب FiveM QBCore كامل:
- 6 وصفات تصنيع: قطعة هاشيش، هاشيش ممتاز، زيت هاشيش، سيجارة قنب، سيجارة كوش، قالب هاشيش كبير
- مصنعان افتراضيان بإحداثيات قابلة للتعديل
- نظام لابتوب NUI داخل اللعبة مع 5 صفحات: نباتاتي، المصانع، السوق، الإحصائيات، التنبيهات
- تجارة بين اللاعبين + نظام ضرائب 10%
- يعمل مع QBCore + oxmysql

## User Personas
- **اللاعب**: يفتح اللابتوب عبر `/cartel` أو F6 أو من زر E عند مصنع
- **مالك السيرفر**: يعدّل الإحداثيات والوصفات والأسعار من config.lua

## Core Requirements
- ✅ 6 وصفات بالضبط
- ✅ مصنعان قابلان للتخصيص
- ✅ NUI Laptop مع 5+ صفحات
- ✅ نظام XP ومستويات
- ✅ ضرائب على التصنيع
- ✅ تجارة P2P
- ✅ أسعار سوق ديناميكية كل 30 دقيقة

## Implementation (2026-02-25)
**FiveM Resource:** `/app/cartel_processing/`
- `fxmanifest.lua` — manifest المورد (QBCore + oxmysql dependencies)
- `config.lua` — كل الإعدادات (إحداثيات، وصفات، ضرائب، أسعار)
- `qb-items.lua` — العناصر للنسخ إلى qb-core
- `sql/install.sql` — 7 جداول DB

**Server (Lua):**
- `db.lua` — XP, level, notifications, bootstrap
- `plants.lua` — منطق النباتات + tick loop (نمو، ماء، حشرات)
- `factories.lua` — منطق التصنيع + queue persistence (يكمل حتى بعد إعادة تشغيل)
- `market.lua` — تحديث الأسعار كل 30 دقيقة + history
- `trades.lua` — تجارة P2P (online + offline payment)
- `notifications.lua` — إشعارات الحدث
- `main.lua` — 14 QBCore callbacks

**Client (Lua):**
- `main.lua` — blips، markers، منطقة الزراعة، أوامر
- `nui.lua` — جسر NUI ↔ السيرفر (10 callbacks)

**NUI (HTML/CSS/JS):**
- `index.html` — هيكل اللابتوب (Topbar + Sidebar + Content)
- `style.css` — Cyber Green Terminal theme كامل (~600 lines)
- `script.js` — منطق UI كامل لـ 6 صفحات + bind handlers (~500 lines)

## Bonus (built earlier and kept):
- Web dashboard في `/app/frontend/` + `/app/backend/` (FastAPI + React) — يمكن استخدامه كـ companion dashboard خارجي إذا أراد المستخدم

## Backlog / P1
- صور items مخصصة (الآن أسماء فقط)
- props 3D للنباتات في اللعبة (مرئية على الأرض)
- نظام شرطة / مداهمات
- voice notifications

## Status: ✅ COMPLETE
