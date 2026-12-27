"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FileSpreadsheet, LoaderCircle, UploadCloud, AlertTriangle } from "lucide-react";

type Preview = { headers:string[]; sample:(string|null)[][]; totalRows:number; fileName:string; sheet:string };
export default function ImportPage() {
  const [file,setFile] = useState<File|null>(null);
  const [preview,setPreview] = useState<Preview|null>(null);
  const [vehicleKey,setVehicleKey] = useState("");
  const [chipNumber,setChipNumber] = useState("");
  const [plate,setPlate] = useState("");
  const [snapshotDate,setSnapshotDate] = useState(new Date().toISOString().slice(0,10));
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState<{kind:"ok"|"error";text:string}|null>(null);
  const [result,setResult] = useState<Record<string,unknown>|null>(null);
  const options = useMemo(()=>preview?.headers.map(h=>({label:h,value:h}))??[],[preview]);

  async function inspect() {
    if(!file) return;
    setBusy(true); setMessage(null); setResult(null);
    try {
      const fd=new FormData(); fd.append("file",file);
      const res=await fetch("/api/import/preview",{method:"POST",body:fd});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error??"تعذر قراءة الملف");
      setPreview(data); setVehicleKey(""); setChipNumber(""); setPlate("");
      setMessage({kind:"ok",text:"تمت قراءة عناوين الأعمدة. اختر لوحة المركبة ورقم الشريحة، ويمكن إضافة الرقم الداخلي كبيان مساعد."});
    } catch(e) {setMessage({kind:"error",text:e instanceof Error?e.message:"حدث خطأ"});}
    finally {setBusy(false);}
  }
  async function commit() {
    if(!file||!vehicleKey||!chipNumber) return;
    setBusy(true); setMessage(null);
    try {
      const fd=new FormData(); fd.append("file",file);
      fd.append("mapping",JSON.stringify({vehicleKey,chipNumber,vehicleCode:plate||undefined}));
      fd.append("snapshotDate",snapshotDate);
      const res=await fetch("/api/import/commit",{method:"POST",body:fd});
      const data=await res.json();
      if(!res.ok) throw new Error(data.error??"فشل الاستيراد");
      setResult(data);
      setMessage({kind:"ok",text:data.baseline?"تم حفظ الملف كنقطة بداية دون احتساب استبدالات.":"تمت معالجة الملف وحفظ نتائج المقارنة."});
    } catch(e) {setMessage({kind:"error",text:e instanceof Error?e.message:"حدث خطأ"});}
    finally {setBusy(false);}
  }
  return <main className="import-shell">
    <header className="import-header"><Link href="/" className="back-link"><ArrowRight size={17}/> العودة للوحة التحكم</Link><span className="eyebrow">DATA INGESTION / WEEKLY SNAPSHOT</span><h1>استيراد ملف أسبوعي</h1><p>ارفع ملف Excel أسبوعيًا، واستخدم لوحة المركبة كمعرّف أساسي للمقارنة بين النسخ.</p></header>
    <section className="import-card">
      <div className="step-title"><span>01</span><div><b>اختيار ملف Excel</b><small>الصيغ المدعومة حاليًا XLSX و XLSM · حد أقصى 15MB</small></div></div>
      <label className="dropzone"><UploadCloud size={30}/><b>{file?file.name:"اختر ملف Excel من جهازك"}</b><small>اسحب الملف إلى هنا أو اضغط للتصفح</small><input type="file" accept=".xlsx,.xlsm" onChange={e=>{setFile(e.target.files?.[0]??null);setPreview(null);setResult(null);setMessage(null)}}/></label>
      <button className="primary-action" disabled={!file||busy} onClick={inspect}>{busy?<LoaderCircle className="spin" size={17}/>:<FileSpreadsheet size={17}/>} قراءة الملف وتحليل الأعمدة</button>
    </section>
    {preview&&<section className="import-card">
      <div className="step-title"><span>02</span><div><b>تأكيد ربط الأعمدة</b><small>لم يتم افتراض أسماء الأعمدة؛ اختر الحقول من الملف المرفوع.</small></div></div>
      <div className="file-meta"><span>اسم الملف: <b>{preview.fileName}</b></span><span>ورقة العمل: <b>{preview.sheet}</b></span><span>صفوف البيانات: <b>{preview.totalRows}</b></span></div>
      <div className="mapping-grid">
        <label>لوحة المركبة – المعرّف الأساسي <em>مطلوب</em><select value={vehicleKey} onChange={e=>setVehicleKey(e.target.value)}><option value="">اختر العمود</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>رقم شريحة الوقود <em>مطلوب</em><select value={chipNumber} onChange={e=>setChipNumber(e.target.value)}><option value="">اختر العمود</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>الرقم الداخلي للمركبة <small>اختياري للتوثيق</small><select value={plate} onChange={e=>setPlate(e.target.value)}><option value="">بدون تحديد</option>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label>تاريخ النسخة <em>مطلوب</em><input type="date" value={snapshotDate} onChange={e=>setSnapshotDate(e.target.value)}/></label>
      </div>
      <div className="preview-table"><b>معاينة أول الصفوف</b><div className="table-wrap"><table><thead><tr>{preview.headers.map(h=><th key={h}>{h||"بدون عنوان"}</th>)}</tr></thead><tbody>{preview.sample.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v??"—"}</td>)}</tr>)}</tbody></table></div></div>
      <div className="warning-note"><AlertTriangle size={17}/><span>تأكد من أن لوحة المركبة ثابتة وفريدة في جميع الملفات الأسبوعية. إذا كان المعرّف غير واضح، لا تعتمد الاستيراد قبل مراجعة الملف.</span></div>
      <button className="primary-action" disabled={!vehicleKey||!chipNumber||vehicleKey===chipNumber||busy} onClick={commit}>{busy?<LoaderCircle className="spin" size={17}/>:<CheckCircle2 size={17}/>} اعتماد الاستيراد وحفظ النسخة</button>
    </section>}
    {message&&<div className={message.kind==="ok"?"feedback success":"feedback error"}>{message.kind==="ok"?<CheckCircle2 size={18}/>:<AlertTriangle size={18}/>} {message.text}</div>}
    {result&&<section className="import-card result-card"><b>ملخص نتيجة الاستيراد</b><div className="result-grid"><div><strong>{String(result.validRows??0)}</strong><small>صف صالح</small></div><div><strong>{String(result.issues??0)}</strong><small>ملاحظات بيانات</small></div><div><strong>{String(result.duplicateChips??0)}</strong><small>شرائح مكررة</small></div></div><p>معرّف دفعة الاستيراد: <code>{String(result.batchId??"")}</code></p></section>}
  </main>;
}
