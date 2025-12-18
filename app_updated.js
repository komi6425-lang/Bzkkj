
async function hashPassword(password) {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const ADMIN_EMAIL = "mzi935520@gmail.com";
const ADMIN_PASSWORD = "f30734863caa1d27e594d6f496545d73c567f286173761de00c20436816d3f5d";

const firebaseConfig = {
  apiKey: "AIzaSyDs7ChIRz7EqsDUznktbK8UktYltvesExo",
  authDomain: "bzm-app-4bac2.firebaseapp.com",
  projectId: "bzm-app-4bac2",
  storageBucket: "bzm-app-4bac2.firebasestorage.app",
  messagingSenderId: "939539897090",
  appId: "1:939539897090:web:6308a448ca735a91e7801b",
  databaseURL: "https://bzm-ts-default-rtdb.firebaseio.com/"
};

function sanitizeEmail(e){ return (e||'').trim().toLowerCase().replace(/\./g,'_'); }
function rawEmailFromKey(k){ return (k||'').replace(/_/g,'.'); }
function setCurrentEmail(e){ if(e) localStorage.setItem('bzm_current', e); else localStorage.removeItem('bzm_current'); }
function currentEmail(){ return localStorage.getItem('bzm_current'); }
function show(id){ document.querySelectorAll('.screen').forEach(s=>s.classList.add('hidden')); const el=document.getElementById(id); if(el) el.classList.remove('hidden'); }

if(window.firebase && !firebase.apps.length){
  firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

const TRANSLATIONS = { 
  en:{ 
    login:"Login", 
    createAccount:"Create Account (Buy card)", 
    chooseCard:"Choose card type", 
    simulatePay:"Proceed to PayPal", 
    userDashboard:"User Dashboard", 
    yourCards:"Your Cards", 
    requestBonus:"Request Bonus", 
    logout:"Logout", 
    adminPanel:"Admin Panel", 
    prices:"Prices", 
    bonuses:"Bonuses (amount)", 
    paypal:"PayPal", 
    saveSettings:"Save Settings", 
    createFree:"Create Free User & Grant N Cards", 
    generate:"Generate Codes", 
    pending:"Pending Bonus Requests", 
    usersCodes:"Users & Codes", 
    footer:"© BZM — demo (local only)", 
    fullName:"Full Name", 
    email:"Email", 
    passwordPH:"Password", 
    referral:"Referral Code (required to buy)", 
    yourPrice:"Your price", 
    yourBonus:"Your bonus" 
  },
  ar:{ 
    login:"تسجيل الدخول", 
    createAccount:"إنشاء حساب (شراء بطاقة)", 
    chooseCard:"اختر نوع البطاقة", 
    simulatePay:"الدفع عبر بايبال", 
    userDashboard:"لوحة المستخدم", 
    yourCards:"بطاقاتك", 
    requestBonus:"طلب مكافأة", 
    logout:"تسجيل الخروج", 
    adminPanel:"لوحة الأدمن", 
    prices:"الأسعار", 
    bonuses:"المكافآت (المبلغ)", 
    paypal:"بايبال", 
    saveSettings:"حفظ الإعدادات", 
    createFree:"إنشاء مستخدم مجاني ومنحه N بطاقات", 
    generate:"توليد أكواد", 
    pending:"طلبات المكافآت المعلقة", 
    usersCodes:"المستخدمون & الأكواد", 
    footer:"© BZM — تجربة محلية", 
    fullName:"الاسم الكامل", 
    email:"البريد الإلكتروني", 
    passwordPH:"كلمة المرور", 
    referral:"كود الإحالة (مطلوب)", 
    yourPrice:"سعرُك", 
    yourBonus:"مكافأتك" 
  } 
};

let CURRENT_LANG = localStorage.getItem('bzm_lang') || 'en';

function applyTranslations(){ 
  const t = TRANSLATIONS[CURRENT_LANG] || TRANSLATIONS.en; 
  document.querySelectorAll('[data-translate]').forEach(element => {
    const key = element.getAttribute('data-translate');
    if (t[key]) {
      element.innerText = t[key];
    }
  });

  if(CURRENT_LANG === 'ar') document.documentElement.dir = 'rtl';
  else document.documentElement.dir = 'ltr';
}

async function ensureDefaultsRealtime(){
  const ref = db.ref('settings/main');
  const snap = await ref.once('value');
  if(!snap.exists()){
    await ref.set({
      prices: { diamond:200, gold:100, silver:50 },
      bonuses: { diamond:600, gold:300, silver:150 },
      paypal: '',
      paypal_urls: { diamond:'', gold:'', silver:'' },
      admin: { email: ADMIN_EMAIL, pass: ADMIN_PASSWORD }
    });
  } else {
    const data = snap.val();
    if(!data.admin){
      await ref.update({ admin: { email: ADMIN_EMAIL, pass: ADMIN_PASSWORD } });
    }
  }
}

db.ref('settings/main').on('value', (snap)=>{
  const s = snap.val() || {};
  const sel = document.getElementById('selected-card');
  if(sel){
    const p = (s.prices) ? s.prices : { diamond:200, gold:100, silver:50 };
    sel.innerHTML = `<option value="">Select Card</option>
      <option value="diamond">Diamond — $${p.diamond}</option>
      <option value="gold">Gold — $${p.gold}</option>
      <option value="silver">Silver — $${p.silver}</option>`;
  }
  if(currentEmail()) loadUser();
});

async function getUserObjByEmailRaw(email){
  const key = sanitizeEmail(email);
  const snap = await db.ref('users/'+key).once('value');
  return snap.exists()? snap.val() : null;
}

document.addEventListener('change', (e)=>{
  if(e.target && e.target.id === 'lang-select'){
    CURRENT_LANG = e.target.value;
    localStorage.setItem('bzm_lang', CURRENT_LANG);
    applyTranslations();
  }
});

async function boot(){
  try{
    await ensureDefaultsRealtime();
    applyTranslations();
    const cur = currentEmail();
    if(cur){
      const exists = await getUserObjByEmailRaw(cur);
      if(exists) await loadUser();
      else show('auth-screen');
    } else show('auth-screen');
  } catch (err) {
    console.error('Boot failed', err);
    alert('Initialization failed: ' + err);
  }
}

boot();
