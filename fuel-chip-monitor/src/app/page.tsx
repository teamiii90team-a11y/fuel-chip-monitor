import { Activity, Archive, ArrowLeftRight, Bell, CarFront, ChartNoAxesCombined, Cpu, FileSpreadsheet, Gauge, LayoutDashboard, Settings, ShieldAlert, Upload } from "lucide-react";

const nav = [
  [LayoutDashboard, "لوحة التحكم", true], [ArrowLeftRight, "المقارنة الأسبوعية", false],
  [CarFront, "سجل المركبات", false], [Cpu, "تتبع الشرائح", false],
  [ShieldAlert, "الحالات الرقابية", false], [Archive, "الأرشيف الأسبوعي", false],
  [ChartNoAxesCombined, "التقارير الشهرية", false], [Settings, "الإعدادات", false],
] as const;

const stats = [
  ["إجمالي السيارات", "—", "بانتظار أول ملف", CarFront],
  ["الشرائح الحالية", "—", "تُحسب بعد الاستيراد", Cpu],
  ["استبدالات هذا الأسبوع", "0", "لا توجد بيانات بعد", ArrowLeftRight],
  ["حالات تحتاج مراجعة", "0", "لا توجد حالات مسجلة", ShieldAlert],
] as const;

export default function Home() {
  return <main className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Gauge size={23}/></div><div><b>FUEL CHIP</b><small>MONITOR</small></div></div>
      <div className="workspace"><span className="dot"/> مساحة العمل الرئيسية</div>
      <nav>{nav.map(([Icon, label, active]) => <a key={label} className={active ? "nav-item active" : "nav-item"} href="#"><Icon size={18}/><span>{label}</span>{active && <i/>}</a>)}</nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldAlert size={17}/><span>نظام رقابي<br/><small>سجل تاريخي غير قابل للمحو</small></span></div><small className="version">الإصدار 1.0 · بنية أولية</small></div>
    </aside>
    <section className="main">
      <header className="topbar"><div><span className="eyebrow">FLEET INTELLIGENCE / OVERVIEW</span><h1>لوحة التحكم</h1><p>نظرة شاملة على شرائح الوقود وحركة الاستبدال في الأسطول.</p></div><div className="top-actions"><a href="/import" className="import-shortcut">+ استيراد ملف</a><button className="icon-btn" aria-label="التنبيهات"><Bell size={18}/></button><div className="user-chip"><div className="avatar">FM</div><span>مسؤول النظام</span></div></div></header>
      <div className="notice"><div className="notice-icon"><Activity size={19}/></div><div><b>ابدأ بإنشاء قاعدة البيانات ثم ارفع أول ملف أسبوعي</b><p>سيتم اعتماد أول ملف كنقطة بداية (Baseline)، ولن يُحتسب كعملية استبدال.</p></div><span className="notice-tag">SETUP REQUIRED</span></div>
      <div className="section-head"><div><h2>مؤشرات الأسطول</h2><p>تتحدث المؤشرات تلقائيًا بعد اعتماد أول استيراد.</p></div><span className="period">كل الفترات <span>⌄</span></span></div>
      <div className="stats">{stats.map(([label, value, sub, Icon]) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><div className="stat-icon"><Icon size={19}/></div></div><strong>{value}</strong><small>{sub}</small></article>)}</div>
      <div className="content-grid">
        <article className="panel chart-panel"><div className="panel-head"><div><h3>اتجاه استبدال الشرائح</h3><p>معدل الاستبدالات حسب الأسبوع</p></div><span className="muted-pill">آخر 12 أسبوعًا</span></div><div className="empty-chart"><div className="chart-grid"><span/><span/><span/><span/></div><div className="chart-empty-inner"><div className="chart-icon"><ChartNoAxesCombined size={25}/></div><b>لا توجد بيانات تاريخية حتى الآن</b><small>ارفع أول ملف Excel لبدء بناء سجل المقارنات.</small></div><div className="axis"><span>الأسبوع 1</span><span>الأسبوع 4</span><span>الأسبوع 8</span><span>الأسبوع 12</span></div></div></article>
        <article className="panel health-panel"><div className="panel-head"><div><h3>حالة البيانات</h3><p>مؤشرات جودة الاستيراد</p></div><span className="live-dot">● جاهز للإعداد</span></div><div className="health-empty"><div className="health-ring"><FileSpreadsheet size={26}/></div><b>بانتظار أول استيراد</b><small>سيظهر هنا توزيع السجلات السليمة والمتعارضة والناقصة.</small></div><div className="legend"><span><i className="teal"/> سليم</span><span><i className="amber"/> يحتاج مراجعة</span><span><i className="red"/> بيانات متعارضة</span></div></article>
      </div>
      <article className="panel table-panel"><div className="panel-head"><div><h3>آخر التغييرات المكتشفة</h3><p>سجل التغييرات بعد المقارنة الأسبوعية</p></div><button className="text-button">عرض الأرشيف <span>←</span></button></div><div className="table-wrap"><table><thead><tr><th>كود السيارة</th><th>رقم اللوحة</th><th>الشريحة السابقة</th><th>الشريحة الجديدة</th><th>تاريخ الاكتشاف</th><th>التصنيف</th></tr></thead><tbody><tr><td colSpan={6}><div className="table-empty"><Upload size={21}/><b>لا توجد تغييرات مسجلة</b><span>ستظهر هنا نتائج المقارنة بعد رفع ملفين أسبوعيين على الأقل.</span></div></td></tr></tbody></table></div></article>
      <footer><span>FUEL CHIP MONITOR © 2026</span><span>واجهة عربية · RTL · جاهز لربط قاعدة البيانات</span></footer>
    </section>
  </main>;
}