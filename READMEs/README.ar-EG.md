<p align="center">
  <img src="../assets/logo.svg" width="88" height="88" alt="شعار Understand Anything" />
</p>

<h1 align="center">Understand Anything</h1>

<p align="center" dir="rtl">
  <strong>حوّل أي قاعدة شيفرة (codebase) أو قاعدة معرفة (knowledge base) أو مستندات إلى مخطط معرفي (knowledge graph) تفاعلي تستكشفه وتبحث فيه وتطرح عليه الأسئلة.</strong>
  <br />
  <em>يعمل مع Claude Code و Devin و Codex و Cursor و Copilot و Gemini CLI وغيرها.</em>
</p>

<p align="center">
  <a href="https://trendshift.io/repositories/23482" target="_blank"><img src="https://trendshift.io/api/badge/repositories/23482" alt="Understand Anything | Trendshift" style="width: 250px; height: 55px;" width="250" height="55"/></a>
</p>

<p align="center">
  <a href="../README.md">English</a> | <a href="README.zh-CN.md">简体中文</a> | <a href="README.zh-TW.md">繁體中文</a> | <a href="README.ja-JP.md">日本語</a> | <a href="README.ko-KR.md">한국어</a> | <a href="README.es-ES.md">Español</a> | <a href="README.tr-TR.md">Türkçe</a> | <a href="README.ru-RU.md">Русский</a> | <a href="README.vi-VN.md">Tiếng Việt</a> | <a href="README.ar-EG.md">العربية</a>
</p>

<p align="center">
  <a href="#-البدء-السريع"><img src="https://img.shields.io/badge/Quick_Start-blue" alt="البدء السريع" /></a>
  <a href="https://github.com/KnowifyLab/Understand-Anything/blob/main/LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow" alt="الترخيص: MIT" /></a>
  <a href="https://docs.anthropic.com/en/docs/claude-code"><img src="https://img.shields.io/badge/Claude_Code-8A2BE2" alt="Claude Code" /></a>
  <a href="#codex"><img src="https://img.shields.io/badge/Codex-000000" alt="Codex" /></a>
  <a href="#vs-code--github-copilot"><img src="https://img.shields.io/badge/Copilot-24292e" alt="Copilot" /></a>
  <a href="#copilot-cli"><img src="https://img.shields.io/badge/Copilot_CLI-24292e" alt="Copilot CLI" /></a>
  <a href="#gemini-cli"><img src="https://img.shields.io/badge/Gemini_CLI-4285F4" alt="Gemini CLI" /></a>
  <a href="#opencode"><img src="https://img.shields.io/badge/OpenCode-38bdf8" alt="OpenCode" /></a>
  <a href="#mistral-vibe-cli"><img src="https://img.shields.io/badge/Vibe_CLI-7c3aed" alt="Vibe CLI" /></a>
  <a href="#trae"><img src="https://img.shields.io/badge/Trae-7e22ce" alt="Trae" /></a>
  <a href="#devin"><img src="https://img.shields.io/badge/Devin-111111" alt="Devin" /></a>
  <a href="https://understand-anything.com"><img src="https://img.shields.io/badge/Homepage-d4a574" alt="الصفحة الرئيسية" /></a>
  <a href="https://understand-anything.com/demo/"><img src="https://img.shields.io/badge/Live_Demo-00c853" alt="عرض حي" /></a>
</p>

<p align="center">
  <img src="../assets/hero.png" alt="Understand Anything — حوّل أي قاعدة شيفرة إلى مخطط معرفي تفاعلي" width="800" />
</p>

<div dir="rtl">

> [!TIP]
> **جديد: Understand Anything Cloud.** حلّل مرة واحدة، ثم شارك المخطط عبر رابط، أو احتفظ بخريطة خاصة واحدة لفريقك كله باستخدام `/understand-publish`. يفتحها زملاؤك دون إعادة تشغيل التحليل. تبدأ الباقات من 5 دولارات شهريًا. [اطّلع على الباقات ←](https://understand-anything.com/pricing)

---

**انضممت للتو إلى فريق جديد، وقاعدة الشيفرة 200,000 سطر. من أين تبدأ أصلًا؟**

Understand Anything [إضافة (plugin) لـ Claude Code](https://code.claude.com/docs/en/plugins-reference#plugins-reference) تحلّل مشروعك عبر خط معالجة متعدد الوكلاء (multi-agent pipeline)، وتبني مخططًا معرفيًا لكل ملف ودالة (function) وصنف (class) واعتمادية (dependency)، ثم تمنحك لوحة تحكم (dashboard) تفاعلية لاستكشاف ذلك كله بصريًا. كفّ عن قراءة الشيفرة على غير هدى، وابدأ برؤية الصورة الكاملة.

> **ليس الهدف مخططًا يبهرك بمدى تعقيد قاعدة الشيفرة لديك، بل مخططًا يعلّمك بهدوء كيف تترابط أجزاؤها كلها.**

---

## ✨ المزايا

> [!NOTE]
> **تريد أن تتخطى القراءة؟** جرّب [العرض الحي](https://understand-anything.com/demo/) في [صفحتنا الرئيسية](https://understand-anything.com/): لوحة تحكم تفاعلية بالكامل يمكنك تحريكها وتكبيرها والبحث فيها واستكشافها داخل متصفحك مباشرة.

### استكشف المخطط البنيوي

تنقّل في قاعدة الشيفرة بوصفها مخططًا معرفيًا تفاعليًا: كل ملف ودالة وصنف يمثّل عقدة (node) يمكنك النقر عليها والبحث عنها واستكشافها. حدّد أي عقدة لترى ملخصات بإنجليزية بسيطة، وعلاقاتها، وجولات إرشادية.

### افهم منطق الأعمال

انتقل إلى طريقة عرض النطاق (domain view) لترى كيف تقابل شيفرتك عمليات الأعمال الحقيقية: النطاقات والتدفقات والخطوات معروضة في مخطط أفقي.

### حلّل قواعد المعرفة

وجّه `/understand-knowledge` إلى [ويكي LLM على نمط Karpathy](https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f) لتحصل على مخطط معرفي بتخطيط موجَّه بالقوى (force-directed) مع تجميع للمجتمعات (community clustering). يستخرج المحلل الحتمي (deterministic parser) روابط الويكي والفئات من `index.md`، ثم يكتشف وكلاء (agents) LLM العلاقات الضمنية، ويستخرجون الكيانات، ويُبرزون الادعاءات، فيتحول الويكي لديك إلى مخطط من الأفكار المترابطة يسهل التنقل فيه.

<table>
  <tr>
    <td width="50%" valign="top" dir="rtl">
      <h3>🧭 جولات إرشادية</h3>
      <p>جولات مولَّدة تلقائيًا في البنية المعمارية، مرتبة حسب الاعتماديات. تعلّم قاعدة الشيفرة بالترتيب الصحيح.</p>
    </td>
    <td width="50%" valign="top" dir="rtl">
      <h3>🔍 بحث تقريبي</h3>
      <p>اعثر على عُقد المخطط بمطابقة الأسماء والأوصاف والوسوم. ابحث عن "auth" لتجد الملفات والدوال ذات الصلة.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" dir="rtl">
      <h3>📊 تحليل أثر التغييرات (Diff)</h3>
      <p>اعرف أي أجزاء النظام تتأثر بتغييراتك قبل أن تُجري الإيداع (commit)، وافهم الآثار المتتابعة عبر قاعدة الشيفرة.</p>
    </td>
    <td width="50%" valign="top" dir="rtl">
      <h3>🎭 واجهة تتكيف مع المستخدم</h3>
      <p>تضبط لوحة التحكم مستوى التفاصيل حسب هويتك: مطوّر مبتدئ، أو مدير منتج، أو مستخدم متمرس.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top" dir="rtl">
      <h3>🏗️ عرض الطبقات</h3>
      <p>تجميع تلقائي حسب الطبقة المعمارية (API و Service و Data و UI و Utility) مع مفتاح ألوان.</p>
    </td>
    <td width="50%" valign="top" dir="rtl">
      <h3>📚 مفاهيم اللغة</h3>
      <p>12 نمطًا برمجيًا (الأنواع العامة generics، والإغلاقات closures، والمزخرفات decorators، وغيرها) مشروحة في سياقها أينما ظهرت.</p>
    </td>
  </tr>
</table>

---

## 🚀 البدء السريع

### 1. ثبّت الإضافة

</div>

```bash
/plugin marketplace add KnowifyLab/Understand-Anything
/plugin install understand-anything
```

<div dir="rtl">

> **التحديث:** شغّل `/plugin` واختر **Installed → understand-anything → Update now**. للحصول على الإصدارات الجديدة تلقائيًا، افتح **Marketplaces → understand-anything** وفعّل التحديث التلقائي (auto-update). يتحقق Understand Anything أيضًا من GitHub مرة واحدة يوميًا على الأكثر بحثًا عن إصدار جديد، ويخبرك عند صدوره. لا يرسل أي بيانات من مشروعك؛ اضبط `UA_NO_UPDATE_CHECK=1` لإيقافه.

> **تستخدم نموذجًا محليًا؟** لأغراض الخصوصية أو بيئات المؤسسات، وجّه منصتك إلى مزوّد نماذج محلي مثل [Ollama](https://docs.ollama.com/integrations)، واتبع دليل التكامل الخاص به لتغيير مزوّد النموذج.

### 2. حلّل قاعدة الشيفرة

</div>

```bash
/understand
```

<div dir="rtl">

يفحص خط معالجة متعدد الوكلاء مشروعك، ويستخرج كل ملف ودالة وصنف واعتمادية، ثم يبني مخططًا معرفيًا يُحفظ في `.ua/knowledge-graph.json`. (المشاريع التي فيها مجلد `.understand-anything/` تواصل استخدامه: يبقى هو مجلد البيانات متى وُجد، فلا حاجة إلى أي ترحيل.)

> **تنبيه بشأن استهلاك الرموز (tokens):** يحلّل أول تشغيل لـ `/understand` قاعدة الشيفرة كلها، وقد يستهلك عددًا كبيرًا من الرموز في المشاريع الكبيرة. ننصح بتشغيله ضمن باقة رموز أو اشتراك، أو باستخدام نموذج محلي (انظر أعلاه) للتهيئة. التشغيلات اللاحقة تزايدية (incremental) افتراضيًا، أي يُعاد تحليل الملفات المتغيرة فقط، لذا تستهلك رموزًا أقل بكثير.

**مخرجات بلغتك:** استخدم `--language` لتوليد المحتوى باللغة التي تفضّلها:

</div>

```bash
# توليد المحتوى بالصينية (知识图节点描述和 Dashboard UI)
/understand --language zh

# اللغات المدعومة: en (الافتراضية)، zh، zh-TW، ja، ko، ru، vi
```

<div dir="rtl">

في **أول تشغيل** داخل مشروع، أي حين لا تمرّر `--language` ولا تكون هناك لغة محفوظة بعد، يكتشف `/understand` اللغة التي تحادثه بها. فإن لم تكن الإنجليزية، يطلب منك التأكيد (أو اختيار غيرها) قبل التوليد؛ ولا تتأثر المحادثات بالإنجليزية. يُحفظ اختيارك في `.ua/config.json` ويُعاد استخدامه في كل تشغيل لاحق.

يؤثر المعامل `--language` في:
- ملخصات العُقد وأوصافها في المخطط المعرفي
- تسميات واجهة لوحة التحكم وأزرارها وتلميحاتها
- شروح الجولات الإرشادية

### 3. استكشف لوحة التحكم

</div>

```bash
/understand-dashboard
```

<div dir="rtl">

تُفتح لوحة تحكم ويب تفاعلية تعرض قاعدة الشيفرة في صورة مخطط: ملوّن حسب الطبقة المعمارية، وقابل للبحث والنقر. حدّد أي عقدة لترى شيفرتها وعلاقاتها وشرحًا بإنجليزية بسيطة.

### 4. واصل التعلّم

</div>

```bash
# اسأل أي سؤال عن قاعدة الشيفرة
/understand-chat How does the payment flow work?

# حلّل أثر تغييراتك الحالية
/understand-diff

# تعمّق في ملف أو دالة بعينها
/understand-explain src/auth/login.ts

# أنشئ دليل تأهيل لأعضاء الفريق الجدد
/understand-onboard

# استخرج معرفة نطاق الأعمال (النطاقات، والتدفقات، والخطوات)
/understand-domain

# حلّل قاعدة معرفة على شكل ويكي LLM بنمط Karpathy
/understand-knowledge ~/path/to/wiki

# أعد التشغيل متى شئت: تزايدي افتراضيًا (يُعيد تحليل الملفات المتغيرة فقط)
/understand

# حدّث تلقائيًا مع كل إيداع عبر خطاف post-commit
/understand --auto-update

# اقصر التحليل على مجلد فرعي (للمستودعات الأحادية الضخمة، monorepos)
/understand src/frontend

# شارك المخطط عبر رابط أو مع فريقك (Understand Anything Cloud)
/understand-publish
```

<div dir="rtl">

---

## 🌐 التثبيت على منصات متعددة

يعمل Understand-Anything على عدة منصات برمجة بالذكاء الاصطناعي.

### Claude Code (Native)

</div>

```bash
/plugin marketplace add KnowifyLab/Understand-Anything
/plugin install understand-anything
```

<div dir="rtl">

### التثبيت بسطر واحد (Codex / OpenCode / OpenClaw / Gemini CLI / Pi Agent / Vibe CLI / VS Code Copilot / Hermes / Cline / KIMI CLI / Trae / Nanobot / Kiro / Devin)

**macOS / Linux:**

</div>

```bash
curl -fsSL https://raw.githubusercontent.com/KnowifyLab/Understand-Anything/main/install.sh | bash
# أو تخطَّ السؤال بتمرير اسم المنصة:
curl -fsSL https://raw.githubusercontent.com/KnowifyLab/Understand-Anything/main/install.sh | bash -s codex
```

<div dir="rtl">

**Windows (PowerShell):**

</div>

```powershell
iwr -useb https://raw.githubusercontent.com/KnowifyLab/Understand-Anything/main/install.ps1 | iex
```

<div dir="rtl">

يستنسخ المثبّت المستودع إلى `~/.understand-anything/repo` وينشئ الروابط الرمزية (symlinks) المناسبة للمنصة المختارة. أعد تشغيل واجهة الأوامر أو بيئة التطوير (CLI/IDE) بعد ذلك.

> **ملاحظة عن استدعاء المهارات (skills):** تختلف بادئة الاستدعاء من منصة لأخرى. تستخدم معظم المنصات أوامر الشرطة المائلة (`/understand`)، لكن **Codex يستخدم `$` بدلًا منها**: اكتب `$understand` لا `/understand`. وإن لم تتعرّف منصتك على أيٍّ من البادئتين، فاطلب ذلك بلغة عادية: *"Use the understand skill to analyze this project."*

- قيم `<platform>` المدعومة: `gemini`، `codex`، `opencode`، `pi`، `openclaw`، `vibe`، `vscode`، `hermes`، `cline`، `kimi`، `trae`، `nanobot`، `kiro`، `devin`
- التحديث لاحقًا:
  - macOS / Linux: `./install.sh --update`
  - Windows: `& "$HOME/.understand-anything/repo/install.ps1" -Update`
- إلغاء التثبيت:
  - macOS / Linux: `./install.sh --uninstall <platform>`
  - Windows: `& "$HOME/.understand-anything/repo/install.ps1" -Uninstall <platform>`

### Cursor

يكتشف Cursor الإضافة تلقائيًا عبر `.cursor-plugin/plugin.json` عند استنساخ هذا المستودع. لا حاجة إلى تثبيت يدوي: يكفي أن تستنسخه وتفتحه في Cursor.

إن لم يلتقطها الاكتشاف التلقائي، فثبّتها يدويًا: افتح **Cursor Settings → Plugins**، والصق `https://github.com/KnowifyLab/Understand-Anything` في حقل البحث، وأضفها من هناك.

### VS Code + GitHub Copilot

</div>

```bash
/plugin marketplace add KnowifyLab/Understand-Anything
/plugin install understand-anything@understand-anything
```

<div dir="rtl">

يكتشف VS Code مع GitHub Copilot (v1.108+) الإضافة تلقائيًا عبر `.copilot-plugin/plugin.json` عند استنساخ هذا المستودع. لا حاجة إلى تثبيت يدوي: يكفي أن تستنسخه وتفتحه في VS Code.

للمهارات الشخصية (المتاحة في كل المشاريع)، شغّل `install.sh` المذكور أعلاه مع المنصة `vscode`.

### Copilot CLI

</div>

```bash
copilot plugin install KnowifyLab/Understand-Anything:understand-anything-plugin
```

<div dir="rtl">

### Kiro CLI / IDE

</div>

```bash
curl -fsSL https://raw.githubusercontent.com/KnowifyLab/Understand-Anything/main/install.sh | bash -s kiro
```

<div dir="rtl">

بعد التثبيت:
- **Kiro CLI**: `kiro-cli chat --agent understand "Analyze this project"`
- **Kiro IDE**: تُربط المهارات برابط رمزي في `~/.kiro/skills/` ويُكتب الوكيل `understand` في `~/.kiro/agents/understand.json`، فيصبح كلاهما متاحًا بعد إعادة تشغيل بيئة التطوير.

للمهارات الشخصية (المتاحة في كل المشاريع)، شغّل `install.sh` المذكور أعلاه مع المنصة `kiro`.

### Devin

يأتي دعم Devin في جزأين: **إضافة** تولّد المخططات، و**خادم MCP** اختياري للاستعلام عنها وفتح لوحات التحكم.

**الإضافة (موصى بها).** تحصل على مهارات `/understand-anything:*` ضمن مساحة أسمائها، وخطافات (hooks) التحديث التلقائي بعد الإيداع، والوكلاء الفرعيين (subagents) للتحليل. يحمّل Devin الإضافة عبر توافقه مع إضافات Claude:

</div>

```bash
devin auth login   # تتطلب إدارة الإضافات تسجيل الدخول
devin plugins install KnowifyLab/Understand-Anything#understand-anything-plugin
```

<div dir="rtl">

ثم في أي مشروع:

</div>

```bash
/understand-anything:understand
```

<div dir="rtl">

**المهارات فقط.** يستخدم هذا الخيار المثبّت ذا السطر الواحد المذكور أعلاه مع المنصة `devin`. يربط المهارات برابط رمزي في `~/.agents/skills/` التي يحمّلها Devin على نحو شامل، ويمنحك `/understand` و `/understand-chat` وغيرهما دون مساحة أسماء. لا يسجّل خطافات التحديث التلقائي.

**خادم MCP (اختياري).** يقدّم مخططًا موجودًا إلى Devin (status / search / explain / diff / onboard / dashboard). ابنِ مساحة العمل مرة واحدة (`pnpm install && pnpm -r build`)، ثم سجّل الخادم في ملف المشروع `.devin/config.json`:

</div>

```json
{
  "mcpServers": {
    "understand-anything": {
      "command": "node",
      "args": ["/absolute/path/to/Understand-Anything/understand-anything-plugin/packages/mcp/bin/understand-anything-mcp.mjs"]
    }
  }
}
```

<div dir="rtl">

المرجع الكامل للأدوات وأمثلة للعملاء الآخرين موجودة في [`understand-anything-plugin/packages/mcp/README.md`](../understand-anything-plugin/packages/mcp/README.md).

### Antigravity

ثبّتها إضافةً أصلية (تتضمن المهارات والوكلاء الفرعيين):

</div>

```bash
agy plugin install https://github.com/KnowifyLab/Understand-Anything/tree/main/understand-anything-plugin
```

<div dir="rtl">

### توافق المنصات

| المنصة | الحالة | طريقة التثبيت |
|----------|--------|----------------|
| Claude Code | ✅ أصلي | سوق الإضافات (Plugin marketplace) |
| Cursor | ✅ مدعوم | اكتشاف تلقائي |
| VS Code + GitHub Copilot | ✅ مدعوم | اكتشاف تلقائي |
| Copilot CLI | ✅ مدعوم | تثبيت الإضافة |
| Codex | ✅ مدعوم | `install.sh codex` |
| OpenCode | ✅ مدعوم | `install.sh opencode` |
| OpenClaw | ✅ مدعوم | `install.sh openclaw` |
| Antigravity | ✅ مدعوم | `agy plugin install` |
| Gemini CLI | ✅ مدعوم | `install.sh gemini` |
| Pi Agent | ✅ مدعوم | `install.sh pi` |
| Vibe CLI | ✅ مدعوم | `install.sh vibe` |
| Hermes | ✅ مدعوم | `install.sh hermes` |
| Cline | ✅ مدعوم | `install.sh cline` |
| KIMI CLI | ✅ مدعوم | `install.sh kimi` |
| Trae | ✅ مدعوم | `install.sh trae` |
| Nanobot | ✅ مدعوم | `install.sh nanobot` |
| Kiro CLI / IDE | ✅ مدعوم | `install.sh kiro` |
| Devin | ✅ مدعوم | `devin plugins install` أو `install.sh devin` |

---

## 📦 شارك المخطط مع فريقك

المخطط مجرد ملف JSON: **أودِعه مرة واحدة، فيستغني زملاؤك عن تشغيل خط المعالجة**. مفيد لتأهيل الأعضاء الجدد، ومراجعات طلبات السحب (PR)، والتوثيق بوصفه شيفرة (docs-as-code).

> **مثال:** [GoogleCloudPlatform/microservices-demo](https://github.com/GoogleCloudPlatform/microservices-demo): مشروع مرجعي بلغات Go و Java و Python و Node مع مخطط مودَع فيه.

**ما الذي تودعه:** كل ما في `.ua/` *ما عدا* `intermediate/` و `diff-overlay.json` (فهما ملفات عمل محلية مؤقتة). (المشاريع القديمة تستخدم `.understand-anything/`، فضع اسم هذا المجلد في ما يلي إن كان هو الموجود.)

</div>

```gitignore
.ua/intermediate/
.ua/diff-overlay.json
```

<div dir="rtl">

**حافظ على حداثته:** فعّل `/understand --auto-update`، فيُحدّث خطاف post-commit المخطط تزايديًا لكي يصل كل إيداع ومعه مخطط مطابق. أو أعد تشغيل `/understand` يدويًا قبل الإصدارات.

**المخططات الكبيرة (10 MB فأكثر):** تتبّعها باستخدام **git-lfs**.

</div>

```bash
git lfs install
git lfs track ".ua/*.json"
git add .gitattributes .ua/
```

<div dir="rtl">

### النشر على Understand Anything Cloud

يرفع `/understand-publish` المخطط إلى [understand-anything.com](https://understand-anything.com) ويطبع رابطًا إلى لوحة التحكم التفاعلية الكاملة: لا شيء تودعه، ولا شيء يثبّته زملاؤك. الرفع جزء من باقتَي Pro و Team: تبقى المخططات خاصة أو تُشارك عبر رابط، وتضيف باقة Team مساحة عمل مشتركة للفريق وطرق عرض لعدة مستودعات، وكلتاهما تقدّم المخطط لوكلائك عبر MCP. التفاصيل في [docs/cloud.md](../docs/cloud.md)، والباقات في [understand-anything.com/pricing](https://understand-anything.com/pricing).

### اعرض لوحة التحكم دون Claude Code

بعد توليد المخطط وإيداعه، يستطيع أي فرد في الفريق فتحه بأمر واحد: دون Claude Code، ودون LLM، ودون مفتاح API. لا يلزم إلا Node.js (18 أو أحدث):

</div>

```bash
npx https://github.com/KnowifyLab/Understand-Anything/releases/latest/download/understand-anything-viewer.tgz /path/to/analyzed/project
```

<div dir="rtl">

تطبع الطرفية عنوان URL مزوّدًا برمز وصول (`http://127.0.0.1:5173/?token=…`) وتفتح لوحة التحكم التفاعلية الكاملة في متصفحك. يجب أن يحتوي مجلد المشروع (الافتراضي: المجلد الحالي) على مجلد البيانات المودَع (`.ua/`، أو `.understand-anything/` في المشاريع القديمة). يُقدَّم كل شيء للقراءة فقط من القرص المحلي: لا استدعاءات لأي LLM، ولا تغادر أي بيانات جهازك.

تعمل من نسخة مستنسخة بدلًا من ذلك؟ شغّل `pnpm install && pnpm --filter @understand-anything/core build`، ثم `GRAPH_DIR=/path/to/analyzed/project pnpm dev:dashboard` يؤدي الشيء نفسه عبر خادم التطوير Vite.

---

## 🔧 ما وراء الكواليس

### مزيج Tree-sitter و LLM

يؤدي التحليل الساكن (static analysis) ونماذج LLM كلٌّ منهما ما يُحسنه:

- **Tree-sitter (حتمي):** يحلّل الشيفرة المصدرية إلى شجرة صياغة ملموسة (concrete syntax tree) ويستخرج الحقائق البنيوية: الاستيرادات، والتصديرات، وتعريفات الدوال والأصناف، ومواضع الاستدعاء، والوراثة. تُحلّ مسبقًا في `importMap` خلال مرحلة الفحص وتُمرَّر إلى محللات الملفات (file-analyzers) حتى لا تعيد استنتاج الاستيرادات من المصدر. المدخل نفسه ← المخرج نفسه، في كل تشغيل. ويشغّل أيضًا اكتشاف التغييرات القائم على البصمات (fingerprints) للتحديثات التزايدية.
- **LLM (دلالي):** يقرأ البنية المحللة إلى جانب المصدر الأصلي لينتج ما لا تستطيعه المحللات: ملخصات بإنجليزية بسيطة، ووسومًا، وتعيين الطبقات المعمارية، وربطًا بنطاقات الأعمال، وجولات إرشادية، وإشارات إلى مفاهيم اللغة.

هذا التقسيم هو سبب قابلية المخطط لإعادة الإنتاج في جانبه البنيوي (الشيفرة نفسها تعطي دائمًا الحواف (edges) نفسها)، مع التقاطه للمقصد في جانبه الدلالي (الغرض *من* الملف، لا مجرد ما يستورده).

### خط معالجة متعدد الوكلاء

ينسّق الأمر `/understand` عمل 5 وكلاء متخصصين، ويضيف `/understand-domain` وكيلًا سادسًا، ويضيف `/understand-knowledge` وكيلًا سابعًا:

| الوكيل                   | الدور                                                                                                               | يستخدمه                 |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------- |
| `project-scanner`       | يكتشف الملفات، ويتعرّف على اللغات وأطر العمل                                                                  | `/understand`           |
| `file-analyzer`         | يستخرج الدوال والأصناف والاستيرادات، وينتج عُقد المخطط وحوافه                                               | `/understand`           |
| `architecture-analyzer` | يحدد الطبقات المعمارية                                                                                    | `/understand`           |
| `tour-builder`          | يولّد جولات تعليمية إرشادية                                                                                    | `/understand`           |
| `graph-reviewer`        | يتحقق من اكتمال المخطط والتكامل المرجعي. يعمل مضمّنًا افتراضيًا؛ استخدم `--review` لمراجعة كاملة بـ LLM | `/understand`           |
| `domain-analyzer`       | يستخرج نطاقات الأعمال والتدفقات وخطوات العمليات                                                                | `/understand-domain`    |
| `article-analyzer`      | يستخرج الكيانات والادعاءات والعلاقات الضمنية من مقالات الويكي                                           | `/understand-knowledge` |

تعمل محللات الملفات بالتوازي، بما يصل إلى 5 عمّال متزامنين و20–30 ملفًا في كل دفعة.

يدعم خط المعالجة أيضًا التحديثات التزايدية: يُعاد تحليل الملفات التي تغيرت منذ آخر تشغيل فقط.

---

## 🎥 المجتمع

جولة تعريفية من إعداد المجتمع، قدّمتها **Better Stack**.

<p align="center">
  <a href="https://www.youtube.com/watch?v=VmIUXVlt7_I"><img src="https://img.youtube.com/vi/VmIUXVlt7_I/maxresdefault.jpg" alt="جولة تعريفية من المجتمع قدّمتها Better Stack: شاهدها على YouTube" width="480" /></a>
  <br />
  <em><a href="https://www.youtube.com/watch?v=VmIUXVlt7_I">شاهدها على YouTube &larr;</a></em>
</p>

صنعت فيديو أو تدوينة أو درسًا تعليميًا؟ افتح مشكلة (issue) أو طلب سحب (PR)، ويسعدنا عرضه هنا.

---

## 🤝 المساهمة

المساهمات مرحَّب بها! إليك طريقة البدء:

1. فرّع المستودع (Fork)
2. أنشئ فرعًا للميزة (`git checkout -b feature/my-feature`)
3. شغّل الاختبارات (`pnpm --filter @understand-anything/core test`)
4. أودِع تغييراتك وافتح طلب سحب (pull request)

يرجى فتح مشكلة أولًا للتغييرات الكبيرة حتى نناقش النهج.

---

<p align="center">
  <strong>كفّ عن قراءة الشيفرة على غير هدى، وابدأ بفهم كل شيء.</strong>
</p>

## Star History

<a href="https://www.star-history.com/?repos=KnowifyLab%2FUnderstand-Anything&type=date&legend=top-left">
 <picture>
   <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/image?repos=KnowifyLab/Understand-Anything&type=date&theme=dark&legend=top-left" />
   <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/image?repos=KnowifyLab/Understand-Anything&type=date&legend=top-left" />
   <img alt="الرسم البياني لـ Star History" src="https://api.star-history.com/image?repos=KnowifyLab/Understand-Anything&type=date&legend=top-left" />
 </picture>
</a>

<p align="center">
  <em>شكرًا لكل من استخدمه وساهم فيه؛ فمعرفة أنه يوفر على الناس وقتهم هي ما جعل بناءه جديرًا بالعناء.</em>
</p>

<p align="center">
  ترخيص MIT &copy; Yuxiang Lin و Infinite Universe, Inc.
</p>

</div>
