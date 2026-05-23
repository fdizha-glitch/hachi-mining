import { useState, useEffect } from "react";
import {
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from "recharts";

// ── Colour palette ──────────────────────────────────────────────────────────
const GOLD = "#00B875";
const GOLD_LIGHT = "#36D399";
const GOLD_DIM = "#047857";
const BG = "#F6F8FA";
const CARD = "#FFFFFF";
const BORDER = "#E4E8EF";
const MUTED = "#687385";
const TEXT = "#151A22";
const GREEN = "#00B875";
const RED = "#E5484D";
const BLUE = "#2563EB";
const PURPLE = "#7C3AED";
const ORANGE = "#F59E0B";
const INK = "#111827";
const SOFT_GREEN = "#E9FBF4";
const PANEL = "#FAFBFC";
const FONT = "Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
const MONO = "'SFMono-Regular', Consolas, 'Liberation Mono', monospace";

// ── Data generators ─────────────────────────────────────────────────────────
function r(a, b) { return +(a + Math.random() * (b - a)).toFixed(2); }
function ri(a, b) { return Math.floor(r(a, b)); }

const DAYS   = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const YEARS  = ["2021","2022","2023","2024","2025"];

const STORAGE_KEY = "hachi-mining-dashboard-v2";

const createDailyData = () => DAYS.map(day => ({
  label: day,
  ore: r(28,52), millingRecovery: r(72,88), leachingRecovery: r(80,94),
  goldOutput: r(85,240), fuel: r(180,340), chemicals: r(420,780),
  millBits: ri(2,9), electricity: r(320,600),
}));

const createMonthlyData = () => MONTHS.map(month => ({
  label: month,
  ore: r(700,1400), millingRecovery: r(74,87), leachingRecovery: r(81,93),
  goldOutput: r(2000,6000), fuel: r(4500,9000), chemicals: r(10000,20000),
  millBits: ri(40,120), electricity: r(8000,18000),
}));

const createYearlyData = () => YEARS.map(year => ({
  label: year,
  ore: r(8000,18000), millingRecovery: r(75,88), leachingRecovery: r(82,94),
  goldOutput: r(24000,75000), fuel: r(55000,110000), chemicals: r(120000,240000),
  millBits: ri(500,1400), electricity: r(100000,220000),
}));

function createSampleData() {
  return {
    daily: createDailyData(),
    monthly: createMonthlyData(),
    yearly: createYearlyData(),
  };
}

// ── Helpers ─────────────────────────────────────────────────────────────────
function sumF(arr, key) { return arr.reduce((a,row)=>a+row[key],0); }
function avgF(arr, key) { return sumF(arr,key)/arr.length; }
function pct(a,b) { return b===0?0:+(((a-b)/b)*100).toFixed(1); }
function fmtK(n) { return n>=1000?(n/1000).toFixed(1)+"k":n.toFixed(0); }
function num(value) { return Number.isFinite(+value) ? +value : 0; }
function overallRecovery(row) { return +((row.millingRecovery * row.leachingRecovery)/100).toFixed(1); }
function oreGrade(row) { return row.ore > 0 ? +((row.goldOutput / row.ore) * 1000).toFixed(1) : 0; }
function costIntensity(row) {
  const consumables = row.fuel + row.chemicals + row.electricity;
  return row.goldOutput > 0 ? +(consumables / row.goldOutput).toFixed(1) : 0;
}

function loadDashboardData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved?.daily?.length && saved?.monthly?.length && saved?.yearly?.length) return saved;
  } catch {
    localStorage.removeItem(STORAGE_KEY);
  }
  return createSampleData();
}

function downloadCsv(view, data) {
  const headers = ["label","ore","millingRecovery","leachingRecovery","goldOutput","fuel","chemicals","millBits","electricity","overallRecovery","oreGrade"];
  const rows = data.map(row => headers.map(key => key === "overallRecovery" ? overallRecovery(row) : key === "oreGrade" ? oreGrade(row) : row[key]));
  const csv = [headers.join(","), ...rows.map(row => row.join(","))].join("\n");
  const blob = new Blob([csv], { type:"text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `hachi-mining-${view}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

// ── Shared components ────────────────────────────────────────────────────────
function KPICard({ label, value, unit, color, icon, trend, trendLabel }) {
  return (
    <div style={{
      background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8,
      padding: "18px 18px", position: "relative", overflow: "hidden",
      display: "flex", flexDirection: "column", gap: 6,
      boxShadow: "0 10px 26px rgba(17,24,39,0.04)",
    }}>
      <div style={{ position:"absolute",top:0,left:0,right:0,height:3,background:color }} />
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"flex-start" }}>
        <span style={{ fontSize:11,letterSpacing:0,color:MUTED,fontWeight:700,textTransform:"uppercase",fontFamily:FONT }}>{label}</span>
        <span style={{ fontSize:17,opacity:0.7 }}>{icon}</span>
      </div>
      <div style={{ display:"flex",alignItems:"baseline",gap:6,marginTop:4 }}>
        <span style={{ fontSize:31,fontWeight:800,color:INK,fontFamily:FONT,lineHeight:1 }}>{value}</span>
        <span style={{ fontSize:12,color:MUTED,fontFamily:MONO }}>{unit}</span>
      </div>
      {trend!==undefined && (
        <div style={{ display:"inline-flex",alignItems:"center",gap:6,fontSize:11,color:trend>=0?GREEN:RED,fontFamily:FONT,fontWeight:700,marginTop:2 }}>
          <span>{trend>=0?"▲":"▼"} {Math.abs(trend)}%</span>
          <span style={{ color:MUTED,fontWeight:600 }}>{trendLabel||"vs previous"}</span>
        </div>
      )}
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{ display:"flex",alignItems:"center",gap:12,margin:"28px 0 14px" }}>
      <div style={{ width:7,height:7,background:GOLD,borderRadius:7 }} />
      <span style={{ fontSize:12,letterSpacing:0,color:TEXT,textTransform:"uppercase",fontWeight:800,fontFamily:FONT }}>{children}</span>
      <div style={{ flex:1,height:1,background:BORDER }} />
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null;
  return (
    <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"10px 14px",
      fontFamily:MONO,fontSize:11,boxShadow:"0 16px 35px rgba(17,24,39,0.14)" }}>
      <div style={{ color:GOLD,marginBottom:6,fontWeight:700 }}>{label}</div>
      {payload.map((p,i)=>(
        <div key={i} style={{ color:p.color,display:"flex",justifyContent:"space-between",gap:20 }}>
          <span>{p.name}</span><span style={{ fontWeight:700 }}>{p.value}</span>
        </div>
      ))}
    </div>
  );
};

// ── Log Data Modal ───────────────────────────────────────────────────────────
function LogModal({ onClose, period, row, onSave }) {
  const [form, setForm] = useState({
    ore: row.ore,
    millingRecovery: row.millingRecovery,
    leachingRecovery: row.leachingRecovery,
    goldOutput: row.goldOutput,
    fuel: row.fuel,
    chemicals: row.chemicals,
    millBits: row.millBits,
    electricity: row.electricity,
  });
  const fields = [
    { key:"ore",             label:"Ore Processed",     unit:"tonnes", color:ORANGE, icon:"⚙️" },
    { key:"millingRecovery", label:"Milling Recovery",  unit:"%",      color:GREEN,  icon:"🔄" },
    { key:"leachingRecovery",label:"Leaching Recovery", unit:"%",      color:BLUE,   icon:"🧫" },
    { key:"goldOutput",      label:"Gold Output",       unit:"grams",  color:GOLD,   icon:"🥇" },
    { key:"fuel",            label:"Fuel Consumed",     unit:"litres", color:ORANGE, icon:"⛽" },
    { key:"chemicals",       label:"Chemicals Used",    unit:"litres", color:BLUE,   icon:"🧪" },
    { key:"millBits",        label:"Hammer Mill Bits",  unit:"pieces", color:RED,    icon:"🔩" },
    { key:"electricity",     label:"Electricity",       unit:"kWh",    color:PURPLE, icon:"⚡" },
  ];
  return (
    <div style={{ position:"fixed",inset:0,zIndex:999,background:"rgba(0,0,0,0.45)",
      backdropFilter:"blur(4px)",display:"flex",alignItems:"center",justifyContent:"center",padding:20 }}
      onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{
        background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"28px 24px",
        width:"min(640px, calc(100vw - 40px))",maxHeight:"90dvh",overflowY:"auto",
        boxShadow:"0 24px 70px rgba(17,24,39,0.24)",boxSizing:"border-box",
      }}>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
          <div>
            <div style={{ fontSize:16,fontWeight:900,color:INK,letterSpacing:0 }}>LOG {period.toUpperCase()} DATA</div>
            <div style={{ fontSize:12,color:MUTED,fontFamily:FONT,fontWeight:700,marginTop:2 }}>Hachi Mining · Kwekwe, Zimbabwe</div>
          </div>
          <button onClick={onClose} style={{ background:"transparent",border:`1px solid ${BORDER}`,
            color:MUTED,borderRadius:6,padding:"4px 10px",cursor:"pointer",fontSize:16,flexShrink:0 }}>✕</button>
        </div>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(220px,1fr))",gap:12 }}>
          {fields.map(({ key,label,unit,color,icon })=>(
            <div key={key} style={{ background:PANEL,border:`1px solid ${BORDER}`,borderRadius:8,
              padding:"14px 16px",borderTop:`3px solid ${color}` }}>
              <div style={{ display:"flex",alignItems:"center",gap:6,marginBottom:8 }}>
                <span style={{ fontSize:14 }}>{icon}</span>
                <div style={{ fontSize:10,color:MUTED,letterSpacing:0,fontFamily:FONT,fontWeight:800,textTransform:"uppercase" }}>{label}</div>
              </div>
              <div style={{ display:"flex",alignItems:"center",gap:8 }}>
                <input type="number" placeholder="0" value={form[key]}
                  onChange={e=>setForm(f=>({...f,[key]:e.target.value}))}
                  style={{ flex:1,background:"transparent",border:"none",borderBottom:`1px solid ${color}55`,
                    color:INK,padding:"4px 0",fontFamily:FONT,fontSize:22,fontWeight:900,outline:"none" }} />
                <span style={{ fontSize:11,color:MUTED,fontFamily:MONO,whiteSpace:"nowrap" }}>{unit}</span>
              </div>
            </div>
          ))}
        </div>
        <button onClick={() => {
          onSave({
            ...row,
            ore: num(form.ore),
            millingRecovery: num(form.millingRecovery),
            leachingRecovery: num(form.leachingRecovery),
            goldOutput: num(form.goldOutput),
            fuel: num(form.fuel),
            chemicals: num(form.chemicals),
            millBits: Math.round(num(form.millBits)),
            electricity: num(form.electricity),
          });
          onClose();
        }} style={{ marginTop:24,width:"100%",padding:"14px",
          background:GOLD,border:"none",borderRadius:8,
          color:"#FFFFFF",fontWeight:900,fontSize:14,letterSpacing:0,fontFamily:FONT,
          cursor:"pointer",textTransform:"uppercase" }}>
          ✓ SAVE {row.label.toUpperCase()} ENTRY
        </button>
      </div>
    </div>
  );
}

// ── Summary Table ─────────────────────────────────────────────────────────────
function SummaryTable({ data, labelHeader, activeIdx, onSelect, totalLabel }) {
  const cols = [
    { key:"label",           head:labelHeader, color:TEXT,   fmt:v=>v },
    { key:"ore",             head:"Ore (t)",   color:ORANGE, fmt:fmtK },
    { key:"millingRecovery", head:"Mill %",    color:GREEN,  fmt:v=>v.toFixed(1)+"%" },
    { key:"leachingRecovery",head:"Leach %",   color:BLUE,   fmt:v=>v.toFixed(1)+"%" },
    { key:"goldOutput",      head:"Gold (g)",  color:GOLD,   fmt:fmtK },
    { key:"fuel",            head:"Fuel (L)",  color:ORANGE, fmt:fmtK },
    { key:"chemicals",       head:"Chem (L)",  color:BLUE,   fmt:fmtK },
    { key:"millBits",        head:"Bits",      color:RED,    fmt:v=>v },
    { key:"electricity",     head:"kWh",       color:PURPLE, fmt:fmtK },
  ];
  return (
    <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,overflow:"auto",boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
      <table style={{ width:"100%",borderCollapse:"collapse",fontFamily:FONT,fontSize:12 }}>
        <thead>
          <tr style={{ borderBottom:`1px solid ${BORDER}`,background:PANEL }}>
            {cols.map(c=>(
              <th key={c.key} style={{ padding:"12px 14px",textAlign:c.key==="label"?"left":"right",
                color:MUTED,fontSize:10,letterSpacing:0,textTransform:"uppercase",whiteSpace:"nowrap",fontWeight:800 }}>{c.head}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row,i)=>(
            <tr key={row.label} onClick={()=>onSelect(i)}
              style={{ borderBottom:`1px solid ${BORDER}`,background:i===activeIdx?SOFT_GREEN:"transparent",
                cursor:"pointer",transition:"background 0.15s" }}>
              {cols.map(c=>(
                <td key={c.key} style={{ padding:"10px 14px",textAlign:c.key==="label"?"left":"right",
                  color:i===activeIdx&&c.key==="label"?GOLD:c.color,
                  fontWeight:(i===activeIdx&&c.key==="label")||c.key==="goldOutput"?700:400 }}>
                  {c.fmt(row[c.key])}
                </td>
              ))}
            </tr>
          ))}
          <tr style={{ background:PANEL,borderTop:`2px solid ${BORDER}` }}>
            <td style={{ padding:"12px 14px",color:GOLD,fontWeight:800,fontSize:10,letterSpacing:0 }}>{totalLabel}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:ORANGE,fontWeight:700 }}>{fmtK(sumF(data,"ore"))}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:GREEN }}>{avgF(data,"millingRecovery").toFixed(1)}%</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:BLUE }}>{avgF(data,"leachingRecovery").toFixed(1)}%</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:GOLD,fontWeight:700 }}>{fmtK(sumF(data,"goldOutput"))}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:TEXT }}>{fmtK(sumF(data,"fuel"))}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:TEXT }}>{fmtK(sumF(data,"chemicals"))}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:RED }}>{sumF(data,"millBits")}</td>
            <td style={{ padding:"12px 14px",textAlign:"right",color:PURPLE }}>{fmtK(sumF(data,"electricity"))}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

// ── Charts Panel ──────────────────────────────────────────────────────────────
function ChartsPanel({ data }) {
  return (
    <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",gap:16 }}>
      <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"20px 16px",boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
        <div style={{ fontSize:12,color:TEXT,letterSpacing:0,fontWeight:800,fontFamily:FONT,marginBottom:12 }}>GOLD OUTPUT (g)</div>
        <ResponsiveContainer width="100%" height={175}>
          <AreaChart data={data} margin={{ top:4,right:4,left:-20,bottom:0 }}>
            <defs>
              <linearGradient id="gg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={GOLD} stopOpacity={0.25}/>
                <stop offset="95%" stopColor={GOLD} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
            <XAxis dataKey="label" tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false} tickFormatter={fmtK}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Area type="monotone" dataKey="goldOutput" name="Gold (g)" stroke={GOLD} strokeWidth={2} fill="url(#gg)" dot={{ fill:GOLD,r:3 }} activeDot={{ r:5 }}/>
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"20px 16px",boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
        <div style={{ fontSize:12,color:TEXT,letterSpacing:0,fontWeight:800,fontFamily:FONT,marginBottom:12 }}>RECOVERY RATES (%)</div>
        <ResponsiveContainer width="100%" height={175}>
          <LineChart data={data} margin={{ top:4,right:4,left:-20,bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
            <XAxis dataKey="label" tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false}/>
            <YAxis domain={[60,100]} tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Legend wrapperStyle={{ fontSize:11,fontFamily:FONT,color:MUTED }}/>
            <Line type="monotone" dataKey="millingRecovery" name="Milling %" stroke={GREEN} strokeWidth={2} dot={{ r:3 }}/>
            <Line type="monotone" dataKey="leachingRecovery" name="Leaching %" stroke={BLUE} strokeWidth={2} dot={{ r:3 }}/>
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"20px 16px",boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
        <div style={{ fontSize:12,color:TEXT,letterSpacing:0,fontWeight:800,fontFamily:FONT,marginBottom:12 }}>ORE PROCESSED (t)</div>
        <ResponsiveContainer width="100%" height={175}>
          <BarChart data={data} margin={{ top:4,right:4,left:-20,bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
            <XAxis dataKey="label" tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false} tickFormatter={fmtK}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Bar dataKey="ore" name="Ore (t)" fill={ORANGE} radius={[4,4,0,0]} fillOpacity={0.85}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"20px 16px",boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
        <div style={{ fontSize:12,color:TEXT,letterSpacing:0,fontWeight:800,fontFamily:FONT,marginBottom:12 }}>CONSUMABLES</div>
        <ResponsiveContainer width="100%" height={175}>
          <BarChart data={data} margin={{ top:4,right:4,left:-20,bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke={BORDER}/>
            <XAxis dataKey="label" tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false}/>
            <YAxis tick={{ fill:MUTED,fontSize:10,fontFamily:FONT }} axisLine={false} tickLine={false} tickFormatter={fmtK}/>
            <Tooltip content={<CustomTooltip/>}/>
            <Legend wrapperStyle={{ fontSize:11,fontFamily:FONT,color:MUTED }}/>
            <Bar dataKey="fuel" name="Fuel (L)" fill={ORANGE} radius={[2,2,0,0]} fillOpacity={0.75}/>
            <Bar dataKey="chemicals" name="Chem (L)" fill={BLUE} radius={[2,2,0,0]} fillOpacity={0.75}/>
            <Bar dataKey="electricity" name="Elec (kWh)" fill={PURPLE} radius={[2,2,0,0]} fillOpacity={0.75}/>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

function InsightPanel({ data, selected }) {
  const bestGold = data.reduce((best,row) => row.goldOutput > best.goldOutput ? row : best, data[0]);
  const weakestRecovery = data.reduce((weak,row) => overallRecovery(row) < overallRecovery(weak) ? row : weak, data[0]);
  const lastThree = data.slice(Math.max(0, data.length - 3));
  const forecast = +(avgF(lastThree, "goldOutput")).toFixed(1);
  const selectedGrade = oreGrade(selected);
  const selectedIntensity = costIntensity(selected);
  const health = overallRecovery(selected) >= 78 && selectedGrade >= 3000 ? "Strong" : overallRecovery(selected) >= 68 ? "Watch" : "At Risk";
  const healthColor = health === "Strong" ? GREEN : health === "Watch" ? ORANGE : RED;

  const insights = [
    { label:"Run Health", value:health, detail:`${overallRecovery(selected)}% total recovery`, color:healthColor },
    { label:"Best Gold", value:bestGold.label, detail:`${fmtK(bestGold.goldOutput)}g produced`, color:GOLD },
    { label:"Weakest Recovery", value:weakestRecovery.label, detail:`${overallRecovery(weakestRecovery)}% total recovery`, color:RED },
    { label:"Next Forecast", value:`${fmtK(forecast)}g`, detail:"based on recent periods", color:BLUE },
    { label:"Ore Grade", value:`${selectedGrade} g/t`, detail:`${selected.ore.toFixed(1)} tonnes processed`, color:PURPLE },
    { label:"Resource Intensity", value:selectedIntensity, detail:"inputs per gram of gold", color:ORANGE },
  ];

  return (
    <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))",gap:12 }}>
      {insights.map(item => (
        <div key={item.label} style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"16px 16px",borderTop:`3px solid ${item.color}`,boxShadow:"0 10px 26px rgba(17,24,39,0.04)" }}>
          <div style={{ fontSize:10,color:MUTED,letterSpacing:0,fontFamily:FONT,fontWeight:800,textTransform:"uppercase" }}>{item.label}</div>
          <div style={{ marginTop:7,fontSize:23,fontWeight:800,color:INK,lineHeight:1 }}>{item.value}</div>
          <div style={{ marginTop:7,fontSize:11,color:MUTED,fontFamily:FONT,fontWeight:600 }}>{item.detail}</div>
        </div>
      ))}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function MiningDashboard() {
  const [view, setView] = useState("daily");
  const [dataStore, setDataStore] = useState(loadDashboardData);
  const [activeIdx, setActiveIdx] = useState({ daily:6, monthly:new Date().getMonth(), yearly:4 });
  const [now, setNow] = useState(new Date());
  const [logOpen, setLogOpen] = useState(false);

  useEffect(()=>{
    const t = setInterval(()=>setNow(new Date()),1000);
    return ()=>clearInterval(t);
  },[]);

  useEffect(()=>{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataStore));
  },[dataStore]);

  const data      = dataStore[view];
  const idx       = activeIdx[view];
  const d         = data[idx];
  const prev      = data[Math.max(0,idx-1)];
  const overall   = overallRecovery(d);

  const saveEntry = (entry) => {
    setDataStore(store => ({
      ...store,
      [view]: store[view].map((row,i) => i === idx ? entry : row),
    }));
  };

  const resetData = () => {
    const next = createSampleData();
    setDataStore(next);
    setActiveIdx({ daily:6, monthly:new Date().getMonth(), yearly:4 });
  };

  const meta = {
    daily:   { prevLabel:"vs yesterday",    heroSub:`This Week · ${d.label}`,        tableLabel:"Day",   totalLabel:"WEEK TOTAL",    title:"Daily" },
    monthly: { prevLabel:"vs prev month",   heroSub:`2025 · ${d.label}`,             tableLabel:"Month", totalLabel:"YEAR TOTAL",    title:"Monthly" },
    yearly:  { prevLabel:"vs prev year",    heroSub:`All-Time · ${d.label}`,         tableLabel:"Year",  totalLabel:"ALL-TIME TOTAL",title:"Yearly" },
  }[view];

  const VIEWS = [
    { key:"daily",   label:"Daily",   icon:"📅" },
    { key:"monthly", label:"Monthly", icon:"📆" },
    { key:"yearly",  label:"Yearly",  icon:"📊" },
  ];

  const isCurrentPeriod = (i) => {
    if (view==="daily")   return i===6;
    if (view==="monthly") return i===new Date().getMonth();
    if (view==="yearly")  return i===4;
    return false;
  };

  return (
    <div style={{ minHeight:"100vh",background:BG,color:TEXT,fontFamily:FONT,padding:"0 0 60px" }}>

      {/* ── Header ── */}
      <div style={{ background:"rgba(255,255,255,0.92)",
        borderBottom:`1px solid ${BORDER}`,padding:"14px 28px",
        display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:12,
        position:"sticky",top:0,zIndex:100,backdropFilter:"blur(14px)",boxShadow:"0 8px 30px rgba(17,24,39,0.05)" }}>

        {/* Logo + name */}
        <div style={{ display:"flex",alignItems:"center",gap:14 }}>
          <div style={{ width:38,height:38,borderRadius:8,flexShrink:0,
            background:INK,
            display:"flex",alignItems:"center",justifyContent:"center",
            fontSize:18,color:GOLD_LIGHT,boxShadow:"0 10px 24px rgba(17,24,39,0.16)" }}>H</div>
          <div>
            <div style={{ fontSize:16,fontWeight:900,color:INK,letterSpacing:0 }}>Hachi Mining</div>
            <div style={{ fontSize:11,color:MUTED,letterSpacing:0,textTransform:"uppercase",fontWeight:700 }}>Gold Operations · Kwekwe, Zimbabwe</div>
          </div>
        </div>

        {/* View switcher — prominent tabs */}
        <div style={{ display:"flex",gap:4,background:PANEL,border:`1px solid ${BORDER}`,borderRadius:8,
          padding:4,boxShadow:"inset 0 1px 0 rgba(255,255,255,0.9)" }}>
          {VIEWS.map(v=>(
            <button key={v.key} onClick={()=>setView(v.key)}
              style={{ padding:"9px 20px",borderRadius:6,border:"none",
                background:view===v.key?CARD:"transparent",
                color:view===v.key?GOLD:INK,
                fontFamily:FONT,fontSize:13,letterSpacing:0,
                cursor:"pointer",fontWeight:800,
                transition:"all 0.2s",display:"flex",alignItems:"center",gap:6,
                boxShadow:view===v.key?"0 8px 18px rgba(17,24,39,0.08)":"none" }}>
              {v.icon} {v.label}
            </button>
          ))}
        </div>

        {/* Clock */}
        <div style={{ textAlign:"right",fontFamily:FONT }}>
          <div style={{ fontSize:17,color:INK,letterSpacing:0,fontWeight:900 }}>{now.toLocaleTimeString("en-GB")}</div>
          <div style={{ fontSize:11,color:MUTED,letterSpacing:0,fontWeight:700 }}>
            {now.toLocaleDateString("en-GB",{ weekday:"short",day:"numeric",month:"short",year:"numeric" })}
          </div>
        </div>
      </div>

      <div style={{ maxWidth:1280,margin:"0 auto",padding:"0 28px" }}>

        {/* ── Period pill bar ── */}
        <div style={{ display:"flex",gap:6,marginTop:20,overflowX:"auto",paddingBottom:4,alignItems:"center" }}>
          {data.map((row,i)=>(
            <button key={row.label} onClick={()=>setActiveIdx(s=>({...s,[view]:i}))}
              style={{ flex:"0 0 auto",padding:"8px 15px",borderRadius:8,
                border:`1px solid ${i===idx?GOLD:BORDER}`,
                background:i===idx?SOFT_GREEN:CARD,
                color:i===idx?GOLD:INK,cursor:"pointer",
                fontFamily:FONT,fontSize:12,letterSpacing:0,fontWeight:800,
                transition:"all 0.18s",display:"flex",alignItems:"center",gap:5 }}>
              {row.label}
              {isCurrentPeriod(i) && <span style={{ fontSize:7,color:GREEN }}>●</span>}
            </button>
          ))}
          <button onClick={() => downloadCsv(view, data)}
            style={{ flex:"0 0 auto",padding:"8px 14px",borderRadius:8,
              border:`1px solid ${BORDER}`,background:CARD,color:INK,
              cursor:"pointer",fontFamily:FONT,fontSize:12,letterSpacing:0,fontWeight:800,
              display:"flex",alignItems:"center",gap:6 }}>
            EXPORT CSV
          </button>
          <button onClick={resetData}
            style={{ flex:"0 0 auto",padding:"8px 14px",borderRadius:8,
              border:`1px solid ${BORDER}`,background:CARD,color:MUTED,
              cursor:"pointer",fontFamily:FONT,fontSize:12,letterSpacing:0,fontWeight:800,
              display:"flex",alignItems:"center",gap:6 }}>
            RESET SAMPLE
          </button>
          <button onClick={()=>setLogOpen(true)}
            style={{ marginLeft:"auto",flex:"0 0 auto",padding:"9px 18px",borderRadius:8,
              border:`1px solid ${GOLD}`,background:GOLD,color:"#FFFFFF",
              cursor:"pointer",fontFamily:FONT,fontSize:12,letterSpacing:0,fontWeight:900,
              boxShadow:"0 12px 24px rgba(0,184,117,0.24)",
              display:"flex",alignItems:"center",gap:6 }}>
            <span style={{ fontSize:14 }}>+</span> LOG DATA
          </button>
        </div>

        {/* ── View label badge ── */}
        <div style={{ marginTop:14,display:"flex",alignItems:"center",gap:10 }}>
          <div style={{ background:SOFT_GREEN,border:`1px solid ${GOLD_LIGHT}`,borderRadius:6,
            padding:"5px 12px",fontFamily:FONT,fontSize:11,color:GOLD_DIM,letterSpacing:0,fontWeight:900 }}>
            {meta.title.toUpperCase()} VIEW
          </div>
          <span style={{ fontSize:12,color:MUTED,fontFamily:FONT,fontWeight:700 }}>Showing: {d.label}</span>
        </div>

        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(190px,1fr))",gap:10,marginTop:14 }}>
          {[
            { label:"Gold Value", value:`$${(d.goldOutput*95.5).toLocaleString(undefined,{maximumFractionDigits:0})}`, move:"+2.4%", color:GREEN },
            { label:"Output Momentum", value:`${pct(d.goldOutput,prev.goldOutput)}%`, move:meta.prevLabel, color:pct(d.goldOutput,prev.goldOutput) >= 0 ? GREEN : RED },
            { label:"Recovery Index", value:`${overall}%`, move:"combined rate", color:BLUE },
            { label:"Ore Grade", value:`${oreGrade(d).toFixed(1)} g/t`, move:"selected period", color:PURPLE },
          ].map(item => (
            <div key={item.label} style={{ background:CARD,border:`1px solid ${BORDER}`,borderRadius:8,padding:"12px 14px",display:"flex",justifyContent:"space-between",alignItems:"center",gap:12 }}>
              <div>
                <div style={{ fontSize:10,color:MUTED,fontWeight:900,textTransform:"uppercase" }}>{item.label}</div>
                <div style={{ marginTop:4,fontSize:20,color:INK,fontWeight:900,lineHeight:1 }}>{item.value}</div>
              </div>
              <div style={{ color:item.color,fontSize:12,fontWeight:900,whiteSpace:"nowrap" }}>{item.move}</div>
            </div>
          ))}
        </div>

        {/* ── Hero card ── */}
        <div style={{ marginTop:12,background:CARD,
          border:`1px solid ${BORDER}`,borderRadius:8,padding:"28px 32px",
          display:"flex",justifyContent:"space-between",alignItems:"center",flexWrap:"wrap",gap:20,
          boxShadow:"0 18px 45px rgba(17,24,39,0.07)",position:"relative",overflow:"hidden" }}>
          <div style={{ position:"absolute",left:0,top:0,bottom:0,width:5,background:GOLD }} />
          <div>
            <div style={{ fontSize:12,letterSpacing:0,color:MUTED,textTransform:"uppercase",fontFamily:FONT,fontWeight:900 }}>
              Gold Production · {meta.heroSub}
            </div>
            <div style={{ fontSize:58,fontWeight:900,color:INK,lineHeight:1.05,letterSpacing:0 }}>
              {fmtK(d.goldOutput)}<span style={{ fontSize:20,fontWeight:700,marginLeft:8,color:MUTED }}>g</span>
            </div>
            <div style={{ fontSize:13,color:GOLD_DIM,fontFamily:FONT,fontWeight:800 }}>
              ≈ USD ${(d.goldOutput*95.5).toLocaleString(undefined,{maximumFractionDigits:0})} · {(d.goldOutput/31.1).toFixed(1)} troy oz
            </div>
          </div>
          <div style={{ display:"flex",gap:28,flexWrap:"wrap" }}>
            {[
              { label:"Milling Recovery",  val:`${d.millingRecovery.toFixed(1)}%`,  color:GREEN },
              { label:"Leaching Recovery", val:`${d.leachingRecovery.toFixed(1)}%`, color:BLUE },
              { label:"Overall Recovery",  val:`${overall}%`,                        color:PURPLE },
            ].map(item=>(
              <div key={item.label} style={{ textAlign:"left",background:PANEL,border:`1px solid ${BORDER}`,borderRadius:8,padding:"14px 16px",minWidth:150 }}>
                <div style={{ fontSize:28,fontWeight:900,color:item.color,lineHeight:1 }}>{item.val}</div>
                <div style={{ marginTop:7,fontSize:10,color:MUTED,letterSpacing:0,fontFamily:FONT,fontWeight:800 }}>{item.label.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── KPI Cards ── */}
        <SectionTitle>{meta.title} Operations · {d.label}</SectionTitle>
        <div style={{ display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(185px,1fr))",gap:12 }}>
          <KPICard label="Ore Processed"  value={fmtK(d.ore)}         unit="t"   icon="⚙️" color={ORANGE} trend={pct(d.ore,prev.ore)}           trendLabel={meta.prevLabel}/>
          <KPICard label="Fuel Consumed"  value={fmtK(d.fuel)}        unit="L"   icon="⛽" color={ORANGE} trend={pct(d.fuel,prev.fuel)}          trendLabel={meta.prevLabel}/>
          <KPICard label="Chemicals Used" value={fmtK(d.chemicals)}   unit="L"   icon="🧪" color={BLUE}   trend={pct(d.chemicals,prev.chemicals)} trendLabel={meta.prevLabel}/>
          <KPICard label="Mill Bits Used" value={d.millBits}          unit="pcs" icon="🔩" color={RED}    trend={pct(d.millBits,prev.millBits)}   trendLabel={meta.prevLabel}/>
          <KPICard label="Electricity"    value={fmtK(d.electricity)} unit="kWh" icon="⚡" color={PURPLE} trend={pct(d.electricity,prev.electricity)} trendLabel={meta.prevLabel}/>
          <KPICard label="Ore Grade"      value={oreGrade(d).toFixed(1)} unit="g/t" icon="📐" color={MUTED}/>
        </div>

        {/* ── Decision support ── */}
        <SectionTitle>{meta.title} Operations Intelligence</SectionTitle>
        <InsightPanel data={data} selected={d}/>

        {/* ── Charts ── */}
        <SectionTitle>{meta.title} Production Trends</SectionTitle>
        <ChartsPanel data={data}/>

        {/* ── Table ── */}
        <SectionTitle>{meta.title} Summary Table</SectionTitle>
        <SummaryTable
          data={data}
          labelHeader={meta.tableLabel}
          activeIdx={idx}
          onSelect={i=>setActiveIdx(s=>({...s,[view]:i}))}
          totalLabel={meta.totalLabel}
        />

        {/* Footer */}
        <div style={{ textAlign:"center",marginTop:40,fontFamily:FONT,fontSize:11,color:MUTED,letterSpacing:0,fontWeight:800 }}>
          HACHI MINING · KWEKWE, ZIMBABWE · GOLD OPERATIONS CONTROL SYSTEM
        </div>
      </div>

      {logOpen && <LogModal onClose={()=>setLogOpen(false)} period={view} row={d} onSave={saveEntry}/>}
    </div>
  );
}
