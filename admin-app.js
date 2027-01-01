(() => {
  'use strict';
  const cfg=window.PLOTMARK_CONFIG;
  const db=window.supabase?.createClient(cfg.url,cfg.key);
  const app=document.getElementById('app'), modal=document.getElementById('modal');
  const publicUrl='https://plotmark-shahdadpur.pages.dev/';
  const content=document.getElementById('modal-content');
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const opts=(items,selected='')=>items.map(v=>`<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(v)}</option>`).join('');
  const field=(label,name,type='text',value='',extra='')=>`<label class="field"><span>${esc(label)}</span><input name="${esc(name)}" type="${type}" value="${esc(value)}" ${extra}></label>`;
  const select=(label,name,items,value='',extra='')=>`<label class="field"><span>${esc(label)}</span><select name="${esc(name)}" ${extra}>${opts(items,value)}</select></label>`;
  const area=(label,name,value='')=>`<label class="field full"><span>${esc(label)}</span><textarea name="${esc(name)}" rows="3" maxlength="3000">${esc(value)}</textarea></label>`;
  const money=n=>new Intl.NumberFormat('en-PK',{maximumFractionDigits:0}).format(Number(n)||0);
  const logo=`<img class="brand-symbol" src="./plotmark-symbol.svg" alt="PlotMark logo" width="48" height="48">`;
  let filter={type:'All properties',area:'',category:'',id:'',sort:'Recent'}, listings=[], settings={};
  let listingPage=1;const listingPageSize=12;
  let adminUser=null, adminSection='Overview', adminRows=[], routeSeq=0, toastTimer, sponsored=null, deferredInstallPrompt=null, installPromptShown=false;
  const publicCatalogueCacheKey='pm-public-catalogue-v1',publicSettingsCacheKey='pm-public-settings-v1';
  let offlineCatalogue=false,catalogueCachedAt=null;
  let recoveryMode=location.hash.includes('type=recovery')||location.hash.includes('access_token=')||new URLSearchParams(location.search).get('type')==='recovery'||(new URLSearchParams(location.search).get('type')==='recovery'&&new URLSearchParams(location.search).has('token_hash'));
  const types=['Property for Sale','Property for Rent'];
  let categories=['Plot','House','Flat','Shop','Office','Residential','Commercial'];
  let cityAreas=["Janipura","Ali Chok","Hala Chok","hardaspura","Jatiya town","azeem bhatti chok","syed mohala","Gulshan-E-iqbal","kabeer town","Sawai Road","Tando Adam Chowk","Shah Latif Colony","Abro Mohala","Maldasi Road","Insaf City","Society","Madarsa Road","Rajput Colony","Mughal Para","Hala Road","Eidgah Road","Muhajir Colony","Somer faqir","Nawabshah Road","Mai Sohni"];
  const defaultPolicy={seller:1,buyer:0,landlord:0,tenant:0};
  const dbType=t=>({'Property for Sale':'Sale','Property for Rent':'Rent','Property Sale':'Sale','Property Rent':'Rent','Sale':'Sale','Rent':'Rent'}[String(t||'').trim()]||t);
  const displayType=t=>({Sale:types[0],Rent:types[1]}[t]||t);
  function photoPurposeLabel(p){
    const rawCategory=String(p?.category||p?.type||'Property').trim();
    const category=rawCategory?rawCategory.charAt(0).toUpperCase()+rawCategory.slice(1).toLowerCase():'Property';
    const purpose=dbType(p?.submission_type||p?.purpose)==='Rent'?'Rent':'Sale';
    return translateText(category+' for '+purpose);
  }
  function toast(s){$('toast').textContent=typeof translateText==='function'?translateText(s):s;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4000);}
  function error(e){return e?.message||String(e||'Please try again.');}
  const languageKey='plotmark-language-v1';
  const requestedLanguage=new URLSearchParams(location.search).get('lang');
  let language=requestedLanguage==='ur'?'ur':requestedLanguage==='en'?'en':localStorage.getItem(languageKey)==='ur'?'ur':'en';
  if(requestedLanguage==='ur'||requestedLanguage==='en')localStorage.setItem(languageKey,requestedLanguage);else if(localStorage.getItem(languageKey)!=='ur')localStorage.setItem(languageKey,'en');
  const englishTranslations={
    'Payment method':'Payment method','Cash':'Cash','Installments':'Installments','Payment Plan':'Payment Plan','Available on Installments':'Available on Installments',
    'Cash Price':'Cash Price','Installments Payment Amount Plan':'Installments Payment Amount Plan','Monthly':'Monthly','Quarterly':'Quarterly','Semi-Annual':'Semi-Annual','Total Installment Price':'Total Installment Price',
    'Installments available':'Installments available','months':'months','Advance Amount':'Advance Amount','Advance Months':'Advance Months','Security Deposit (Optional)':'Security Deposit (Optional)','Rent Payment Details':'Rent Payment Details','Advance rent':'Advance rent','months advance':'months advance','Booking / Down Payment':'Booking / Down Payment','Monthly Installment':'Monthly Installment','Installment Duration (Months)':'Installment Duration (Months)','Quarterly Installment':'Quarterly Installment','Semi-Annual Installment':'Semi-Annual Installment','Possession Payment':'Possession Payment','Additional Payment Plan Details':'Additional Payment Plan Details','Select how the seller is offering this property.':'Select how the seller is offering this property.','Add installment details so buyers can understand the payment schedule.':'Add installment details so buyers can understand the payment schedule.',

    'Shahdadpur ki property,':'Property in Shahdadpur,', 'ab ek hi jagah!':'all in one place!',
    'Apni property sale ya rent par dein, ya apne liye ghar, plot aur commercial property khareedein ya kiraye par lein. PlotMark ke saath property ka safar banayein asaan aur bharosaymand.':'List your property for sale or rent, or find a house, plot or commercial property to buy or rent. Make your property journey easier and more reliable with PlotMark.',
    '✓ Har listing admin ki jaanch ke baad publish hoti hai':'✓ Every listing is reviewed by our team before publication',
    '♙ Aapki zaati maloomat mehfooz rakhi jati hain':'♙ Your personal information is kept private',
    'Aapki bheji gayi property ki tafseelat pehle PlotMark ki team jaanchay gi. Manzoori ke baad hi yeh property public listing mein shamil ki jayegi.':'The PlotMark team will review your property details before publication. Your property will appear in the public listings only after approval.',
    'PlotMark Ke Baare Mein':'About PlotMark','PlotMark Se Rabta Karein':'Contact PlotMark',
    'PlotMark Kya Hai?':'What is PlotMark?','Hamara Maqsad':'Our Mission','PlotMark Kaam Kaise Karta Hai?':'How PlotMark Works?',
    'Hamara Trust System':'Our Trust System','Hamari Commitment':'Our Commitment',
    'Kin Mamlaat Mein Rabta Kar Sakte Hain?':'What Can You Contact Us About?','Hamara Paigham':'A Message from PlotMark',
    'Kaunsi Maloomat Li Ja Sakti Hai?':'What Information May Be Collected?','Maloomat Ka Istemaal':'How Information Is Used',
    'Public Aur Private Maloomat':'Public and Private Information','Documents Ki Hifazat':'Document Protection',
    'Maloomat Ki Hifazat':'Information Security','Correction Ya Deletion Ki Darkhwast':'Requests for Correction or Deletion',
    'Device Storage Aur Offline Access':'Device Storage and Offline Access','Policy Mein Tabdeeli':'Policy Changes',
    'Aakhri Tareekh-e-Tajdeed':'Last Updated','Platform Ka Maqsad':'Platform Purpose',
    'Listing Submit Karne Ki Sharaait':'Listing Submission Requirements','Review Aur Publication':'Review and Publication',
    'Verification Indicators':'Verification Indicators','Buyers, Sellers, Tenants Aur Landlords Ki Zimmedari':'Responsibilities of Buyers, Sellers, Tenants and Landlords',
    'Listing Ki Taza Maloomat':'Keeping Listings Up to Date','Ghair-Munasib Istemaal':'Prohibited Use',
    'Deals Aur Transactions':'Deals and Transactions','Sharaait Mein Tabdeeli':'Changes to These Terms',
    'Property submit karte waqt':'When submitting a property','Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.':'Your feedback matters to us. Please describe your question or issue clearly so our team can guide you.',
    'PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.':'PlotMark aims to provide an easy, organized way to find property in Shahdadpur and submit your own property listing.',
    'Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.':'We want buyers, sellers, tenants and landlords to find property information in one place and connect according to their needs.',
    'Property owner ya authorized person apni property ki details submit karta hai.':'The property owner or an authorized person submits the property details.',
    'PlotMark ki team di gayi maloomat aur listing ka review karti hai.':'The PlotMark team reviews the submitted information and listing.',
    'Review aur approval ke baad listing app par show hoti hai.':'After review and approval, the listing appears in the app.',
    'Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.':'Interested people can view the listing and contact PlotMark for more information.',
    'Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.':'We work to keep listings organized, review reports of incorrect or misleading information, and provide clear information. Please carry out your own checks before making a final property decision.',
    'Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.':'If you need help with buying or renting property, submitting a listing, verification, or another matter, please contact the PlotMark team.',
    'Property sale ya rent ki maloomat':'Information about buying or renting property','Apni property ki listing submit karna':'Submitting your property listing',
    'Listing mein correction ya update karwana':'Requesting a listing correction or update','Verification se mutalliq sawalat':'Verification questions',
    'Ghalat ya gumrah-kun listing report karna':'Reporting an incorrect or misleading listing','Technical masla, feedback ya general complaint':'Technical issues, feedback or general complaints',
    'Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.':'This Privacy Policy explains what information may be collected when you submit a property or use PlotMark, and how that information may be used.',
    'PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.':'Please read these terms before using PlotMark, submitting a property listing or contacting a listing.',
    'Submission type':'Submission type','Submitter role':'Your role','Owner / landlord contact name':'Owner / landlord name',
    'Showing ':'Showing ',' of ':' of ',' photo':' photo','Page ':'Page ','Previous':'Previous','Next':'Next',
    'Your enquiry will include this property’s ID.':'Your enquiry will include this property ID.',
    'Your submission will be reviewed before it appears':'Your submission will be reviewed before it appears',
    'Aapki bheji gayi property ki tafseelat pehle PlotMark ki team jaanchay gi. Manzoori ke baad hi yeh property public listing mein shamil ki jayegi.':'The PlotMark team will review your property details before it is published.'
  };
  Object.assign(englishTranslations,{
    'House near Usmania Masjid':'House near Usmania Masjid',
    'house near usmania masjid':'House near Usmania Masjid',
    'HOUSE NEAR USMANIA MASJID':'House near Usmania Masjid',
    'Shop main Hala chok':'Shop in Hala Chowk',
    'shop main hala chok':'Shop in Hala Chowk',
    'Shop in Hala Chok':'Shop in Hala Chowk',
    'shop in hala chok':'Shop in Hala Chowk',
    'Hala Chok':'Hala Chowk','hala chok':'Hala Chowk',
    'Hala chowk':'Hala Chowk','hala chowk':'Hala Chowk',
    'Janipura':'Janipura','janipura':'Janipura',
    'Shahdadpur':'Shahdadpur','shahdadpur':'Shahdadpur'
  });
  const translations={
    'Payment method':'ادائیگی کا طریقہ','Cash':'نقد ادائیگی','Installments':'اقساط','Payment Plan':'ادائیگی کا منصوبہ','Available on Installments':'اقساط پر دستیاب',
    'Cash Price':'نقد قیمت','Installments Payment Amount Plan':'اقساط کی ادائیگی کا منصوبہ','Monthly':'ماہانہ','Quarterly':'سہ ماہی','Semi-Annual':'ششماہی','Total Installment Price':'کل اقساطی قیمت',
    'Payment Amount Plan':'ادائیگی کی رقم کا منصوبہ','Installment':'قسط','Installment Plan':'اقساط کا منصوبہ','Purpose':'مقصد',
    'Demo Plot — Installment Plan':'ڈیمو پلاٹ — اقساط کا منصوبہ','Demo Listing':'نمونہ پراپرٹی',
    'This is a sample listing for preview purposes only. Cash price: PKR 10,000,000. Total installment price: PKR 15,000,000 over 24 months.':'یہ صرف پیش نظارہ کے لیے ایک نمونہ پراپرٹی ہے۔ نقد قیمت: 1 کروڑ روپے۔ اقساط کی کل قیمت: 1 کروڑ 50 لاکھ روپے، جو 24 ماہ میں ادا ہوں گے۔',
    'DEMO LISTING — not a real property. Cash price PKR 10,000,000. Installment total PKR 15,000,000: booking PKR 3,000,000, 24 monthly payments of PKR 100,000, 8 quarterly payments of PKR 600,000, and 4 semi-annual payments of PKR 1,200,000.':'نمونہ پراپرٹی — یہ حقیقی پراپرٹی نہیں ہے۔ نقد قیمت: 1 کروڑ روپے۔ اقساط کی کل قیمت: 1 کروڑ 50 لاکھ روپے۔ بکنگ: 30 لاکھ روپے، 24 ماہانہ اقساط: 1 لاکھ روپے فی قسط، 8 سہ ماہی اقساط: 6 لاکھ روپے فی قسط، اور 4 ششماہی اقساط: 12 لاکھ روپے فی قسط۔',
    'Installments available':'اقساط دستیاب ہیں','months':'مہینے','Advance Amount':'ایڈوانس رقم','Advance Months':'ایڈوانس کے مہینے','Security Deposit (Optional)':'سیکیورٹی ڈپازٹ (اختیاری)','Rent Payment Details':'کرایے کی ادائیگی کی تفصیلات','Advance rent':'ایڈوانس کرایہ','months advance':'مہینے ایڈوانس','Booking / Down Payment':'بکنگ / ابتدائی ادائیگی','Monthly Installment':'ماہانہ قسط','Installment Duration (Months)':'اقساط کی مدت (مہینے)','Quarterly Installment':'تین ماہ بعد قسط','Semi-Annual Installment':'چھ ماہ بعد قسط','Possession Payment':'قبضے کے وقت ادائیگی','Additional Payment Plan Details':'ادائیگی کے منصوبے کی اضافی تفصیلات','Select how the seller is offering this property.':'منتخب کریں کہ فروخت کنندہ پراپرٹی کس طریقے سے فروخت کر رہا ہے۔','Add installment details so buyers can understand the payment schedule.':'اقساط کی تفصیلات درج کریں تاکہ خریدار ادائیگی کا شیڈول سمجھ سکیں۔',

    'Shahdadpur ki property,':'شہدادپور کی پراپرٹی،',
    'ab ek hi jagah!':'اب ایک ہی جگہ!',
    'Apni property sale ya rent par dein, ya apne liye ghar, plot aur commercial property khareedein ya kiraye par lein. PlotMark ke saath property ka safar banayein asaan aur bharosaymand.':'اپنی پراپرٹی فروخت یا کرائے پر دیں، یا اپنے لیے گھر، پلاٹ اور کمرشل پراپرٹی خریدیں یا کرائے پر لیں۔ PlotMark کے ساتھ پراپرٹی کا سفر آسان اور قابلِ اعتماد بنائیں۔',
    '✓ Har listing admin ki jaanch ke baad publish hoti hai':'✓ ہر لسٹنگ انتظامیہ کی جانچ کے بعد شائع ہوتی ہے',
    '♙ Aapki zaati maloomat mehfooz rakhi jati hain':'♙ آپ کی ذاتی معلومات محفوظ رکھی جاتی ہیں',
    'Property search':'پراپرٹی تلاش کریں','Explore the market':'مارکیٹ دیکھیں',
    'All properties':'تمام پراپرٹیز','For sale':'فروخت کے لیے','For rent':'کرائے کے لیے',
    'Area in Shahdadpur':'شہدادپور میں علاقہ','Property type':'پراپرٹی کی قسم','Property ID':'پراپرٹی آئی ڈی',
    'Search':'تلاش کریں','Property collection':'پراپرٹیز کا مجموعہ','Explore properties':'پراپرٹیز دیکھیں',
    'Sort by':'ترتیب دیں','Recent':'تازہ ترین','Price low to high':'کم قیمت پہلے','Price high to low':'زیادہ قیمت پہلے',
    'All areas':'تمام علاقے','All types':'تمام اقسام','properties found':'پراپرٹیز ملیں',
    'No properties found':'کوئی پراپرٹی نہیں ملی','Try another search or submit a property for review.':'دوبارہ تلاش کریں یا جائزے کے لیے پراپرٹی جمع کروائیں۔',
    'Post property':'پراپرٹی درج کریں','Post Property':'پراپرٹی درج کریں','Sell':'فروخت','Rent':'کرایہ',
    'View property details':'پراپرٹی کی تفصیلات دیکھیں','Previous':'پچھلا','Next':'اگلا',
    'Contact Verified':'رابطہ تصدیق شدہ','Documents Verified':'دستاویزات تصدیق شدہ','Physical Visit':'موقع پر وزٹ',
    'Beds':'بیڈ روم','Baths':'باتھ روم','Electricity':'بجلی','Gas':'گیس','Water':'پانی',
    'Back to properties':'پراپرٹیز پر واپس جائیں','Property unavailable':'پراپرٹی دستیاب نہیں',
    'This listing may no longer be active.':'ممکن ہے یہ لسٹنگ اب فعال نہ ہو۔','No photos available':'تصاویر دستیاب نہیں',
    'Monthly rent':'ماہانہ کرایہ','Asking price':'مطالبہ کردہ قیمت','At a glance':'ایک نظر میں',
    'Property overview':'پراپرٹی کا جائزہ','About this property':'اس پراپرٹی کے بارے میں',
    'Property description':'پراپرٹی کی تفصیل','Reference':'حوالہ','Copy Property ID':'پراپرٹی آئی ڈی کاپی کریں',
    'Interested in this property?':'کیا آپ اس پراپرٹی میں دلچسپی رکھتے ہیں؟','Get in touch':'رابطہ کریں',
    'Contact PlotMark for the latest price, availability and further details. Your enquiry will include this property’s ID.':'تازہ ترین قیمت، دستیابی اور مزید تفصیلات کے لیے PlotMark سے رابطہ کریں۔ آپ کے پیغام میں اس پراپرٹی کی آئی ڈی شامل ہوگی۔',
    'Contact on WhatsApp':'واٹس ایپ پر رابطہ کریں','Call PlotMark':'PlotMark کو کال کریں',
    'Email PlotMark':'PlotMark کو ای میل کریں','Your personal contact details remain private.':'آپ کی ذاتی رابطہ معلومات خفیہ رکھی جاتی ہیں۔',
    'Submit Property for Sale':'فروخت کے لیے پراپرٹی جمع کروائیں','Submit Property for Rent':'کرائے کے لیے پراپرٹی جمع کروائیں',
    'Post a property':'پراپرٹی درج کریں','Submission type':'درخواست کی قسم','Category':'قسم',
    'Property title':'پراپرٹی کا عنوان','Area / neighborhood':'علاقہ / محلہ','Private address':'نجی پتہ',
    'Size':'رقبہ','Unit':'اکائی','Price display':'قیمت دکھانے کا طریقہ','Asking price (PKR)':'مطالبہ کردہ قیمت (روپے)',
    'Bedrooms':'بیڈ رومز','Bathrooms':'باتھ رومز','Utilities':'سہولیات',
    'Seller Commission Agreement':'فروخت کنندہ کا کمیشن معاہدہ',
    'Description':'تفصیل','Owner / landlord contact name':'مالک / مکان مالک کا نام',
    'Private phone':'ذاتی فون نمبر','Submitter role':'درخواست جمع کروانے والے کا کردار',
    'Exact':'مقررہ قیمت','Negotiable':'قیمت قابلِ گفت و شنید','Contact for Price':'قیمت کے لیے رابطہ کریں',
    'owner':'مالک','agent':'ایجنٹ','landlord':'مکان مالک',
    'PlotMark Ke Baare Mein':'PlotMark کے بارے میں','PlotMark Se Rabta Karein':'PlotMark سے رابطہ کریں',
    'Contact Details':'رابطے کی تفصیلات','WhatsApp Par Rabta Karein':'واٹس ایپ پر رابطہ کریں',
    'Kin Mamlaat Mein Rabta Kar Sakte Hain?':'کن معاملات میں رابطہ کر سکتے ہیں؟',
    'Hamara Paigham':'ہمارا پیغام','About':'تعارف','Contact':'رابطہ','Privacy':'رازداری','Terms':'شرائط',
    'Share PlotMark App':'PlotMark ایپ شیئر کریں','© PlotMark · Shahdadpur':'© PlotMark · شہدادپور',
    'Install PlotMark':'PlotMark انسٹال کریں','Install':'انسٹال کریں','Install steps':'انسٹال کرنے کا طریقہ',
    'Not now':'ابھی نہیں','Got it':'ٹھیک ہے','Close':'بند کریں',
    'Your submission will be reviewed before it appears':'آپ کی درخواست شائع ہونے سے پہلے اس کا جائزہ لیا جائے گا',
    'Aapki bheji gayi property ki tafseelat pehle PlotMark ki team jaanchay gi. Manzoori ke baad hi yeh property public listing mein shamil ki jayegi.':'آپ کی بھیجی گئی پراپرٹی کی تفصیلات پہلے PlotMark کی ٹیم چیک کرے گی۔ منظوری کے بعد ہی یہ پراپرٹی لسٹنگ میں شامل کی جائے گی۔',
    'Property for Sale':'فروخت کے لیے پراپرٹی','Property for Rent':'کرائے کے لیے پراپرٹی',
    'sq ft':'مربع فٹ','sq yd':'مربع گز','marla':'مرلہ','kanal':'کنال','acre':'ایکڑ',
    'House':'مکان','Flat':'فلیٹ','Shop':'دکان','Office':'دفتر','Residential':'رہائشی','Commercial':'کمرشل',
    'PlotMark Shahdadpur ke liye aik property platform hai jahan log property for sale aur property for rent ki listings dekh sakte hain. Aap yahan apni property sale ke liye list kar sakte hain ya rent par de sakte hain.':'PlotMark شہدادپور کے لیے ایک پراپرٹی پلیٹ فارم ہے جہاں لوگ فروخت اور کرائے کی پراپرٹیز دیکھ سکتے ہیں۔ آپ اپنی پراپرٹی بھی فروخت یا کرائے کے لیے درج کر سکتے ہیں۔',
    'PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.':'PlotMark کا مقصد شہدادپور میں پراپرٹی تلاش کرنے اور اپنی پراپرٹی کی لسٹنگ جمع کروانے کا آسان اور منظم ذریعہ فراہم کرنا ہے۔',
    'Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.':'ہم چاہتے ہیں کہ خریدار، فروخت کنندگان، کرایہ دار اور مکان مالکان پراپرٹی سے متعلق معلومات ایک جگہ حاصل کر سکیں اور اپنی ضرورت کے مطابق رابطہ کر سکیں۔',
    'PlotMark ki team di gayi maloomat aur listing ka review karti hai.':'PlotMark کی ٹیم فراہم کردہ معلومات اور لسٹنگ کا جائزہ لیتی ہے۔',
    'Review aur approval ke baad listing app par show hoti hai.':'جائزے اور منظوری کے بعد لسٹنگ ایپ پر دکھائی جاتی ہے۔',
    'Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.':'دلچسپی رکھنے والے افراد لسٹنگ دیکھ کر مزید معلومات کے لیے رابطہ کر سکتے ہیں۔',
    'Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.':'ہم لسٹنگز کو منظم رکھنے اور غلط یا گمراہ کن معلومات کی رپورٹس کا جائزہ لینے کی کوشش کرتے ہیں۔ پراپرٹی کے بارے میں حتمی فیصلہ کرنے سے پہلے خود بھی ضروری تصدیق کریں۔',
    'Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.':'اگر آپ کو پراپرٹی کی خرید و فروخت، کرائے، لسٹنگ جمع کروانے یا تصدیق کے بارے میں مدد چاہیے تو PlotMark ٹیم سے رابطہ کریں۔',
    'Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.':'آپ کی رائے اور تجاویز ہمارے لیے اہم ہیں۔ اپنا سوال یا مسئلہ واضح طور پر بتائیں تاکہ ہماری ٹیم آپ کی رہنمائی کر سکے۔',
    'Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.':'یہ رازداری پالیسی بتاتی ہے کہ PlotMark استعمال کرتے یا پراپرٹی جمع کرواتے وقت کون سی معلومات لی جا سکتی ہیں اور انہیں کس مقصد کے لیے استعمال کیا جاتا ہے۔',
    'Platform par aapka naam aur rabta details, property ki maloomat aur location, property ki tasaveer, verification ke liye diye gaye documents aur aapki taraf se di gayi mazeed maloomat li ja sakti hain.':'پلیٹ فارم پر آپ کا نام اور رابطے کی تفصیلات، پراپرٹی کی معلومات اور مقام، تصاویر، تصدیق کے لیے دیے گئے دستاویزات اور آپ کی فراہم کردہ دیگر معلومات لی جا سکتی ہیں۔',
    'Di gayi maloomat listing tayyar karne, submission ka review karne, zaroorat par aapse rabta karne, verification process aur platform ko behtar banane ke liye istemal ho sakti hai.':'فراہم کردہ معلومات لسٹنگ تیار کرنے، درخواست کا جائزہ لینے، ضرورت پڑنے پر آپ سے رابطہ کرنے، تصدیق اور پلیٹ فارم کو بہتر بنانے کے لیے استعمال ہو سکتی ہیں۔',
    'Approved listing mein property ki munasib details, area aur property ki tasaveer show ho sakti hain. Owner ya submitter ki zaati rabta maloomat public listing ka hissa nahi hoti.':'منظور شدہ لسٹنگ میں پراپرٹی کی مناسب تفصیلات، علاقہ اور تصاویر دکھائی جا سکتی ہیں۔ مالک یا درخواست گزار کی ذاتی رابطہ معلومات عوامی لسٹنگ میں شامل نہیں ہوتیں۔',
    'PlotMark munasib ehtiyati iqdamat ke zariye di gayi maloomat ko ghair-mutaliqa rasai ya ghalat istemaal se bachane ki koshish karta hai. Internet par data transfer ya storage ki mukammal security ki guarantee nahi di ja sakti.':'PlotMark مناسب حفاظتی اقدامات کے ذریعے معلومات کو غیر مجاز رسائی اور غلط استعمال سے بچانے کی کوشش کرتا ہے۔ انٹرنیٹ پر ڈیٹا کی مکمل حفاظت کی ضمانت نہیں دی جا سکتی۔',
    'Aap apni di hui maloomat mein correction ya deletion ki darkhwast PlotMark team ko bhej sakte hain. Darkhwast ka jaiza le kar munasib karwai ki jayegi; kuch records zaroori operational ya qanooni wajah se mehfooz rakhne par sakte hain.':'آپ اپنی فراہم کردہ معلومات میں درستگی یا حذف کرنے کی درخواست PlotMark ٹیم کو بھیج سکتے ہیں۔ درخواست کا جائزہ لیا جائے گا؛ کچھ ریکارڈ ضروری عملی یا قانونی وجوہات کی بنا پر محفوظ رکھے جا سکتے ہیں۔',
    'PlotMark saved properties, app install preferences aur offline access ke liye public listing details aur property photos aapke browser ya device par locally store kar sakta hai. Yeh local public data PlotMark ko aapki personal activity ke taur par upload nahi hota. Aap browser ya app storage clear kar ke isay remove kar sakte hain.':'PlotMark محفوظ پراپرٹیز، ایپ کی ترجیحات اور آف لائن رسائی کے لیے عوامی لسٹنگ کی تفصیلات اور تصاویر آپ کے براؤزر یا ڈیوائس میں محفوظ کر سکتا ہے۔ آپ براؤزر یا ایپ کی اسٹوریج صاف کر کے یہ معلومات ہٹا سکتے ہیں۔',
    'PlotMark zaroorat ke mutabiq is policy ko update kar sakta hai. Nayi policy isi page par publish ki jayegi.':'PlotMark ضرورت کے مطابق اس پالیسی کو اپ ڈیٹ کر سکتا ہے۔ نئی پالیسی اسی صفحے پر شائع کی جائے گی۔',
    'PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.':'PlotMark استعمال کرنے، پراپرٹی لسٹنگ جمع کروانے یا کسی لسٹنگ سے رابطہ کرنے سے پہلے یہ شرائط پڑھ لیں۔',
    'PlotMark Shahdadpur mein property for sale aur property for rent ki listings dekhne aur submit karne ka zariya hai.':'PlotMark شہدادپور میں فروخت اور کرائے کی پراپرٹیز دیکھنے اور جمع کروانے کا پلیٹ فارم ہے۔',
    'Submitter ko property ki durust, mukammal aur taza maloomat deni chahiye. Aisi property submit na karein jiske liye aap authorized na hon. Ghalat, na-mukammal ya gumrah-kun maloomat par mabni listing ko review ke dauran roka ya reject kiya ja sakta hai.':'درخواست گزار کو پراپرٹی کی درست، مکمل اور تازہ معلومات دینی چاہئیں۔ ایسی پراپرٹی جمع نہ کروائیں جس کے لیے آپ مجاز نہیں ہیں۔ غلط یا نامکمل معلومات والی لسٹنگ روکی یا مسترد کی جا سکتی ہے۔',
    'Har submission review ke marhalay se guzarti hai. PlotMark listing ko approve aur publish, reject, inactive ya zaroorat par remove kar sakta hai. Listing submit karne se uski publication ki guarantee nahi hoti.':'ہر درخواست کا جائزہ لیا جاتا ہے۔ PlotMark لسٹنگ منظور اور شائع، مسترد، غیر فعال یا ضرورت کے مطابق حذف کر سکتا ہے۔ لسٹنگ جمع کروانے سے اشاعت کی ضمانت نہیں ملتی۔',
    'Contact Verified, Documents Verified aur Physical Visit ke indicators sirf unhi checks ko zahir karte hain jo PlotMark ne mukammal kiye hon. Yeh kisi property ki qanooni haisiyat, ownership, title, condition ya transaction ki mukammal guarantee nahi hain.':'رابطہ تصدیق شدہ، دستاویزات تصدیق شدہ اور موقع پر وزٹ کے نشانات صرف وہی جانچ ظاہر کرتے ہیں جو PlotMark نے مکمل کی ہو۔ یہ ملکیت، قانونی حیثیت، حالت یا لین دین کی مکمل ضمانت نہیں ہیں۔',
    'Har user ko doosri party ki identity, authority, property documents, ownership, condition, availability aur tamam zaroori details apni tasalli ke mutabiq verify karni chahiye. Kisi bhi agreement ya payment se pehle munasib ehtiyat karein.':'ہر صارف کو دوسری پارٹی کی شناخت، اختیار، دستاویزات، ملکیت، حالت اور دستیابی کی خود تصدیق کرنی چاہیے۔ کسی معاہدے یا ادائیگی سے پہلے مناسب احتیاط کریں۔',
    'Property owner ya submitter ko property ke sold, leased, unavailable ya kisi bhi relevant status change ki ittila PlotMark ko deni chahiye. Purani ya ghalat maloomat report ki ja sakti hai.':'پراپرٹی کے مالک یا درخواست گزار کو فروخت، کرائے پر دیے جانے یا دستیابی میں تبدیلی کی اطلاع PlotMark کو دینی چاہیے۔ پرانی یا غلط معلومات کی رپورٹ کی جا سکتی ہے۔',
    'Fraud, spam, fake listings, kisi doosre ki zaati maloomat ka ghair-mujaz istemaal, ya platform ko nuqsan pohanchane wali activity ki ijazat nahi.':'دھوکا دہی، اسپیم، جعلی لسٹنگز، کسی دوسرے کی ذاتی معلومات کا غیر مجاز استعمال یا پلیٹ فارم کو نقصان پہنچانے والی سرگرمی کی اجازت نہیں۔',
    'Property ke mutalliq final inspection, negotiation, agreement, payment aur transaction ka faisla mutaliqa parties ki zimmedari hai. Kisi bhi deal ko final karne se pehle tamam zaroori tasdeeq aur qanooni mashwara hasil karein.':'پراپرٹی کا حتمی معائنہ، مذاکرات، معاہدہ، ادائیگی اور لین دین متعلقہ فریقین کی ذمہ داری ہے۔ کوئی بھی ڈیل حتمی کرنے سے پہلے ضروری تصدیق اور قانونی مشورہ حاصل کریں۔',
    'PlotMark waqtan-fawaqtan in sharaait ko update kar sakta hai. Updated sharaait isi page par publish ki jayengi.':'PlotMark وقتاً فوقتاً ان شرائط کو اپ ڈیٹ کر سکتا ہے۔ نئی شرائط اسی صفحے پر شائع کی جائیں گی۔',
    'Aapki bheji gayi property ki tafseelat pehle PlotMark ki team jaanchay gi. Manzoori ke baad hi yeh property public listing mein shamil ki jayegi.':'آپ کی بھیجی گئی پراپرٹی کی تفصیلات پہلے PlotMark کی ٹیم چیک کرے گی۔ منظوری کے بعد ہی یہ پراپرٹی لسٹنگ میں شامل کی جائے گی۔',
    'Assalam-o-Alaikum!':'السلام علیکم!'
  };
  Object.assign(translations,{
    "main nawabshah van stop ہالا چوک":"مین نوابشاہ وین اسٹاپ، ہالا چوک",
    "Main Nawabshah Van Stop ہالا چوک":"مین نوابشاہ وین اسٹاپ، ہالا چوک",
    "main Nawabshah van stop ہالا چوک":"مین نوابشاہ وین اسٹاپ، ہالا چوک",
    "main nawabshah van stop Hala Chowk":"مین نوابشاہ وین اسٹاپ، ہالا چوک",
    "Main Nawabshah Van Stop Hala Chowk":"مین نوابشاہ وین اسٹاپ، ہالا چوک",
    "PlotMark":"پلاٹ مارک",
    "PlotMark logo":"پلاٹ مارک کا لوگو",
    "Shahdadpur property marketplace":"شہدادپور پراپرٹی مارکیٹ پلیس",
    "Shahdadpur property marketplace":"شہدادپور پراپرٹی مارکیٹ پلیس",
    "Post Property":"پراپرٹی درج کریں",
    "Post property":"پراپرٹی درج کریں",
    "Buy":"خریدیں",
    "Buy a property":"پراپرٹی خریدیں",
    "Looking to buy in Shahdadpur? Contact PlotMark and our team will help you find suitable properties.":"شہدادپور میں پراپرٹی خریدنا چاہتے ہیں؟ پلاٹ مارک سے رابطہ کریں، ہماری ٹیم مناسب پراپرٹی تلاش کرنے میں آپ کی مدد کرے گی۔",
    "Contact on WhatsApp":"واٹس ایپ پر رابطہ کریں",
    "WhatsApp contact is not available yet. Please use the contact details below.":"واٹس ایپ رابطہ فی الحال دستیاب نہیں۔ براہِ کرم نیچے دی گئی رابطے کی تفصیلات استعمال کریں۔",
    "PlotMark contact details are being configured. Please check back shortly.":"پلاٹ مارک کے رابطے کی تفصیلات ترتیب دی جا رہی ہیں۔ براہِ کرم کچھ دیر بعد دوبارہ دیکھیں۔",
    "Contact details are not available yet.":"رابطے کی تفصیلات فی الحال دستیاب نہیں۔",
    "Phone:":"فون:",
    "Email:":"ای میل:",
    "Sponsored":"اشتہار",
    "Featured advertisement":"نمایاں اشتہار",
    "Sponsored advertisement":"اشتہار",
    "You are offline. Showing up to 200 of the most recently saved public listings from ":"آپ آف لائن ہیں۔ حال ہی میں محفوظ کی گئی زیادہ سے زیادہ 200 عوامی لسٹنگز دکھائی جا رہی ہیں، تاریخ: ",
    ". Prices and availability may have changed; contact PlotMark to confirm.":"۔ قیمت اور دستیابی تبدیل ہو سکتی ہے؛ تصدیق کے لیے پلاٹ مارک سے رابطہ کریں۔",
    "This photo could not be opened. Please choose another image.":"یہ تصویر نہیں کھل سکی۔ براہِ کرم دوسری تصویر منتخب کریں۔",
    "Photo compression is not supported by this browser.":"یہ براؤزر تصویر کو کمپریس کرنے کی سہولت نہیں دیتا۔",
    "Photo compression failed. Please try another image.":"تصویر کمپریس نہیں ہو سکی۔ براہِ کرم دوسری تصویر آزمائیں۔",
    "Photo could not be compressed below 800 KB. Please choose a smaller photo.":"تصویر کا سائز 800 KB سے کم نہیں ہو سکا۔ براہِ کرم چھوٹی تصویر منتخب کریں۔",
    "App URL copied.":"ایپ کا لنک کاپی ہو گیا۔",
    "Unable to share app URL.":"ایپ کا لنک شیئر نہیں ہو سکا۔",
    "Install PlotMark":"پلاٹ مارک انسٹال کریں",
    "Add PlotMark to your Home Screen for quick access.":"فوری رسائی کے لیے پلاٹ مارک کو اپنی ہوم اسکرین پر شامل کریں۔",
    "Install PlotMark for faster access and a full-screen app experience.":"تیز رسائی اور مکمل اسکرین ایپ کے تجربے کے لیے پلاٹ مارک انسٹال کریں۔",
    "Install steps":"انسٹال کرنے کا طریقہ",
    "In Safari, tap Share → Add to Home Screen → Add.":"سفاری میں شیئر پر ٹیپ کریں، پھر ہوم اسکرین پر شامل کریں اور آخر میں شامل کریں منتخب کریں۔",
    "All":"تمام",
    "Available":"دستیاب",
    "Negotiable":"قیمت قابلِ گفت و شنید",
    "Cash":"نقد",
    "Custom months":"حسبِ ضرورت مہینے",
    "Contact for price":"قیمت کے لیے رابطہ کریں",
    "Featured":"نمایاں",
    "No image":"تصویر موجود نہیں",
    "Showing ":"دکھائی جا رہی ہیں ",
    " of ":" میں سے ",
    " photos":" تصاویر",
    " photo":" تصویر",
    "Page ":"صفحہ ",
    "1 photo":"1 تصویر",
    "2 photos":"2 تصاویر",
    "3 photos":"3 تصاویر",
    "Property owner or authorized person submits the property details.":"پراپرٹی کا مالک یا مجاز نمائندہ پراپرٹی کی تفصیلات جمع کرواتا ہے۔",
    "Property for Sale":"فروخت کے لیے پراپرٹی",
    "Property for Rent":"کرائے کے لیے پراپرٹی",
    "Please try again.":"براہِ کرم دوبارہ کوشش کریں۔",
    "This listing may no longer be active.":"ممکن ہے یہ لسٹنگ اب فعال نہ ہو۔",
    "Live catalogue is unavailable. Showing the static published catalogue.":"لائیو فہرست دستیاب نہیں۔ محفوظ شدہ شائع شدہ فہرست دکھائی جا رہی ہے۔",
    "Live property listings could not be loaded. Please check your connection and try again.":"پراپرٹی کی تازہ لسٹنگز لوڈ نہیں ہو سکیں۔ اپنا انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔",
    "Marketplace data could not be loaded. Please check your connection and try again.":"مارکیٹ کی معلومات لوڈ نہیں ہو سکیں۔ اپنا انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔",
    "Property details":"پراپرٹی کی تفصیلات",
    "Select area":"علاقہ منتخب کریں",
    "Select property type":"پراپرٹی کی قسم منتخب کریں",
    "Enter Property ID":"پراپرٹی آئی ڈی درج کریں",
    "Search by property ID":"پراپرٹی آئی ڈی سے تلاش کریں",
    "Sort":"ترتیب",
    "Clear":"صاف کریں",
    "Apply":"لاگو کریں",
    "Cancel":"منسوخ کریں",
    "Submit":"جمع کروائیں",
    "Choose photos":"تصاویر منتخب کریں",
    "Add photos":"تصاویر شامل کریں",
    "Maximum 3 photos":"زیادہ سے زیادہ 3 تصاویر",
    "Your name":"آپ کا نام",
    "Your phone number":"آپ کا فون نمبر",
    "I agree":"میں اتفاق کرتا/کرتی ہوں",
    "Please complete all required fields.":"براہِ کرم تمام ضروری خانے پُر کریں۔",
    "Your property has been submitted for review.":"آپ کی پراپرٹی جائزے کے لیے جمع ہو گئی ہے۔",
    "Submission successful":"درخواست کامیابی سے جمع ہو گئی",
    "Something went wrong. Please try again.":"کوئی مسئلہ پیش آیا۔ براہِ کرم دوبارہ کوشش کریں۔",
    "Home":"ہوم",
    "Back to home":"ہوم پر واپس جائیں",
    "Share":"شیئر کریں",
    "Share PlotMark App":"پلاٹ مارک ایپ شیئر کریں",
    "About PlotMark":"پلاٹ مارک کے بارے میں",
    "Contact PlotMark":"پلاٹ مارک سے رابطہ کریں",
    "Privacy Policy":"رازداری کی پالیسی",
    "Terms & Conditions":"شرائط و ضوابط",
    "Contact Details":"رابطے کی تفصیلات",
    "Your enquiry will include this property ID.":"آپ کے پیغام میں اس پراپرٹی کی آئی ڈی شامل ہوگی۔",
  });
  Object.assign(englishTranslations,{
    "Shahdadpur ki property,":"Property in Shahdadpur,",
    "ab ek hi jagah!":"all in one place!",
    "PlotMark Kya Hai?":"What is PlotMark?",
    "Hamara Maqsad":"Our Mission",
    "Hamara Trust System":"Our Trust System",
    "Hamari Commitment":"Our Commitment",
    "Kin Mamlaat Mein Rabta Kar Sakte Hain?":"What Can You Contact Us About?",
    "Hamara Paigham":"A Message from PlotMark",
    "Kaunsi Maloomat Li Ja Sakti Hai?":"What Information May Be Collected?",
    "Maloomat Ka Istemaal":"How Information Is Used",
    "Public Aur Private Maloomat":"Public and Private Information",
    "Documents Ki Hifazat":"Document Protection",
    "Maloomat Ki Hifazat":"Information Security",
    "Correction Ya Deletion Ki Darkhwast":"Requests for Correction or Deletion",
    "Device Storage Aur Offline Access":"Device Storage and Offline Access",
    "Policy Mein Tabdeeli":"Policy Changes",
    "Aakhri Tareekh-e-Tajdeed":"Last Updated",
    "Platform Ka Maqsad":"Platform Purpose",
    "Listing Submit Karne Ki Sharaait":"Listing Submission Requirements",
    "Review Aur Publication":"Review and Publication",
    "Listing Ki Taza Maloomat":"Keeping Listings Up to Date",
    "Ghair-Munasib Istemaal":"Prohibited Use",
    "Deals Aur Transactions":"Deals and Transactions",
    "Sharaait Mein Tabdeeli":"Changes to These Terms",
    "Property submit karte waqt":"When submitting a property",
    "PlotMark Shahdadpur ke liye aik property platform hai jahan log property for sale aur property for rent ki listings dekh sakte hain. Aap yahan apni property sale ke liye list kar sakte hain ya rent par de sakte hain.":"PlotMark is a property platform for Shahdadpur where people can browse properties for sale and rent, or submit their own property for sale or rent.",
    "PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.":"PlotMark aims to provide an easy, organized way to find property in Shahdadpur and submit your own property listing.",
    "Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.":"We want buyers, sellers, tenants and landlords to find property information in one place and connect according to their needs.",
    "Property owner ya authorized person apni property ki details submit karta hai.":"The property owner or an authorized representative submits the property details.",
    "PlotMark ki team di gayi maloomat aur listing ka review karti hai.":"The PlotMark team reviews the submitted information and listing.",
    "Review aur approval ke baad listing app par show hoti hai.":"After review and approval, the listing appears in the app.",
    "Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.":"Interested people can view a listing and contact PlotMark for more information.",
    "Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.":"We work to keep listings organized, review reports of incorrect or misleading information, and provide clear information. Please carry out your own checks before making a final property decision.",
    "Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.":"If you need help buying or renting property, submitting a listing, verification, or another matter, please contact the PlotMark team.",
    "Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.":"Your feedback matters to us. Please describe your question or issue clearly so our team can guide you.",
    "Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.":"This Privacy Policy explains what information may be collected when you submit a property or use PlotMark, and how that information may be used.",
    "PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.":"Please read these terms before using PlotMark, submitting a property listing or contacting a listing.",
    "Platform par aapka naam aur rabta details, property ki maloomat aur location, property ki tasaveer, verification ke liye diye gaye documents aur aapki taraf se di gayi mazeed maloomat li ja sakti hain.":"We may collect your name and contact details, property information and location, property photos, documents submitted for verification, and other information you provide.",
    "Di gayi maloomat listing tayyar karne, submission ka review karne, zaroorat par aapse rabta karne, verification process aur platform ko behtar banane ke liye istemal ho sakti hai.":"Information may be used to prepare listings, review submissions, contact you when needed, complete verification, and improve the platform.",
    "Approved listing mein property ki munasib details, area aur property ki tasaveer show ho sakti hain. Owner ya submitter ki zaati rabta maloomat public listing ka hissa nahi hoti.":"Approved listings may show relevant property details, area and photos. The owner's or submitter's private contact details are not displayed publicly.",
    "PlotMark munasib ehtiyati iqdamat ke zariye di gayi maloomat ko ghair-mutaliqa rasai ya ghalat istemaal se bachane ki koshish karta hai. Internet par data transfer ya storage ki mukammal security ki guarantee nahi di ja sakti.":"PlotMark takes reasonable precautions to protect submitted information from unauthorized access or misuse. Complete security of data transferred or stored online cannot be guaranteed.",
    "Aap apni di hui maloomat mein correction ya deletion ki darkhwast PlotMark team ko bhej sakte hain. Darkhwast ka jaiza le kar munasib karwai ki jayegi; kuch records zaroori operational ya qanooni wajah se mehfooz rakhne par sakte hain.":"You may ask the PlotMark team to correct or delete information you provided. Requests will be reviewed; some records may need to be retained for operational or legal reasons.",
    "PlotMark saved properties, app install preferences aur offline access ke liye public listing details aur property photos aapke browser ya device par locally store kar sakta hai. Yeh local public data PlotMark ko aapki personal activity ke taur par upload nahi hota. Aap browser ya app storage clear kar ke isay remove kar sakte hain.":"PlotMark may store public listing details and property photos locally on your browser or device to support saved preferences and offline access. You can remove this local data by clearing browser or app storage.",
    "PlotMark zaroorat ke mutabiq is policy ko update kar sakta hai. Nayi policy isi page par publish ki jayegi.":"PlotMark may update this policy when needed. The updated policy will be published on this page.",
    "PlotMark Shahdadpur mein property for sale aur property for rent ki listings dekhne aur submit karne ka zariya hai.":"PlotMark is a platform for viewing and submitting property listings for sale and rent in Shahdadpur.",
    "Submitter ko property ki durust, mukammal aur taza maloomat deni chahiye. Aisi property submit na karein jiske liye aap authorized na hon. Ghalat, na-mukammal ya gumrah-kun maloomat par mabni listing ko review ke dauran roka ya reject kiya ja sakta hai.":"Submitters must provide accurate, complete and current property information. Do not submit a property unless you are authorized to do so. Listings with inaccurate, incomplete or misleading information may be held or rejected.",
    "Har submission review ke marhalay se guzarti hai. PlotMark listing ko approve aur publish, reject, inactive ya zaroorat par remove kar sakta hai. Listing submit karne se uski publication ki guarantee nahi hoti.":"Every submission is reviewed. PlotMark may approve and publish, reject, deactivate or remove a listing when necessary. Submission does not guarantee publication.",
    "Contact Verified, Documents Verified aur Physical Visit ke indicators sirf unhi checks ko zahir karte hain jo PlotMark ne mukammal kiye hon. Yeh kisi property ki qanooni haisiyat, ownership, title, condition ya transaction ki mukammal guarantee nahi hain.":"Contact Verified, Documents Verified and Physical Visit indicators show only the checks completed by PlotMark. They do not guarantee a property's legal status, ownership, title, condition or transaction.",
    "Har user ko doosri party ki identity, authority, property documents, ownership, condition, availability aur tamam zaroori details apni tasalli ke mutabiq verify karni chahiye. Kisi bhi agreement ya payment se pehle munasib ehtiyat karein.":"Every user should independently verify the other party's identity and authority, property documents, ownership, condition, availability and all relevant details. Take appropriate precautions before any agreement or payment.",
    "Property owner ya submitter ko property ke sold, leased, unavailable ya kisi bhi relevant status change ki ittila PlotMark ko deni chahiye. Purani ya ghalat maloomat report ki ja sakti hai.":"The property owner or submitter should inform PlotMark if a property is sold, leased, unavailable or its status changes. Outdated or incorrect information may be reported.",
    "Fraud, spam, fake listings, kisi doosre ki zaati maloomat ka ghair-mujaz istemaal, ya platform ko nuqsan pohanchane wali activity ki ijazat nahi.":"Fraud, spam, fake listings, unauthorized use of another person's personal information, and activities that harm the platform are prohibited.",
    "Property ke mutalliq final inspection, negotiation, agreement, payment aur transaction ka faisla mutaliqa parties ki zimmedari hai. Kisi bhi deal ko final karne se pehle tamam zaroori tasdeeq aur qanooni mashwara hasil karein.":"The relevant parties are responsible for final inspection, negotiation, agreements, payments and transactions. Complete all necessary checks and obtain legal advice before finalizing a deal.",
    "PlotMark waqtan-fawaqtan in sharaait ko update kar sakta hai. Updated sharaait isi page par publish ki jayengi.":"PlotMark may update these terms from time to time. Updated terms will be published on this page.",
    "Assalam-o-Alaikum!":"Peace be upon you!",
    "Barah-e-karam meri rehnumai farmayein.":"Please guide me.",
    "Shukriya!":"Thank you!",
  });
  Object.assign(translations,{"PlotMark":"پلاٹ مارک","PlotMark Properties — Shahdadpur":"پلاٹ مارک پراپرٹیز — شہدادپور","Shahdadpur property marketplace":"شہدادپور پراپرٹی مارکیٹ پلیس","PlotMark logo":"پلاٹ مارک کا لوگو","Search properties":"پراپرٹیز تلاش کریں","Find your property":"اپنی پراپرٹی تلاش کریں","Find a property":"پراپرٹی تلاش کریں","Find your next property":"اپنی اگلی پراپرٹی تلاش کریں","Your property journey starts here":"آپ کی پراپرٹی کا سفر یہاں سے شروع ہوتا ہے","Browse properties":"پراپرٹیز دیکھیں","Browse all properties":"تمام پراپرٹیز دیکھیں","Featured properties":"نمایاں پراپرٹیز","Latest properties":"تازہ ترین پراپرٹیز","Property listings":"پراپرٹی لسٹنگز","All properties":"تمام پراپرٹیز","All":"تمام","Any":"کوئی بھی","Select area":"علاقہ منتخب کریں","Select property type":"پراپرٹی کی قسم منتخب کریں","Enter property ID":"پراپرٹی آئی ڈی درج کریں","Search by Property ID":"پراپرٹی آئی ڈی سے تلاش کریں","Search by property ID":"پراپرٹی آئی ڈی سے تلاش کریں","Search properties in Shahdadpur":"شہدادپور میں پراپرٹیز تلاش کریں","Search results":"تلاش کے نتائج","Results":"نتائج","Filters":"فلٹرز","Filter":"فلٹر","Sort":"ترتیب","Sort by":"ترتیب دیں","Newest first":"نئی لسٹنگ پہلے","Oldest first":"پرانی لسٹنگ پہلے","Price: Low to High":"کم قیمت پہلے","Price: High to Low":"زیادہ قیمت پہلے","Clear filters":"فلٹر ختم کریں","Reset":"ری سیٹ کریں","Apply filters":"فلٹر لاگو کریں","Show more":"مزید دکھائیں","Show less":"کم دکھائیں","View details":"تفصیلات دیکھیں","View Details":"تفصیلات دیکھیں","Details":"تفصیلات","Property details":"پراپرٹی کی تفصیلات","Property information":"پراپرٹی کی معلومات","Overview":"جائزہ","Description":"تفصیل","Location":"مقام","Area":"علاقہ","Neighborhood":"محلہ","Price":"قیمت","Price on request":"قیمت کے لیے رابطہ کریں","Contact for price":"قیمت کے لیے رابطہ کریں","Negotiable":"قیمت قابلِ گفت و شنید","Exact price":"مقررہ قیمت","Sale":"فروخت","Rent":"کرایہ","For Sale":"فروخت کے لیے","For Rent":"کرائے کے لیے","Property for sale":"فروخت کے لیے پراپرٹی","Property for rent":"کرائے کے لیے پراپرٹی","Plot":"پلاٹ","House":"مکان","Flat":"فلیٹ","Shop":"دکان","Office":"دفتر","Residential":"رہائشی","Commercial":"کمرشل","Bedrooms":"بیڈ رومز","Bathrooms":"باتھ رومز","Utilities":"سہولیات","Electricity":"بجلی","Gas":"گیس","Water":"پانی","Photos":"تصاویر","No photos available":"تصاویر دستیاب نہیں","Property ID":"پراپرٹی آئی ڈی","Copy ID":"آئی ڈی کاپی کریں","Copy Property ID":"پراپرٹی آئی ڈی کاپی کریں","Copied":"کاپی ہو گیا","Share":"شیئر کریں","Share property":"پراپرٹی شیئر کریں","Contact":"رابطہ","Contact us":"ہم سے رابطہ کریں","Contact PlotMark":"پلاٹ مارک سے رابطہ کریں","Contact on WhatsApp":"واٹس ایپ پر رابطہ کریں","WhatsApp":"واٹس ایپ","Call":"کال کریں","Call now":"ابھی کال کریں","Email":"ای میل","Phone":"فون","Send enquiry":"استفسار بھیجیں","Interested in this property?":"کیا آپ اس پراپرٹی میں دلچسپی رکھتے ہیں؟","Post Property":"پراپرٹی درج کریں","Post property":"پراپرٹی درج کریں","Add Property":"پراپرٹی شامل کریں","Submit Property":"پراپرٹی جمع کروائیں","Submit a property":"پراپرٹی جمع کروائیں","Property submission":"پراپرٹی جمع کروانے کا فارم","Submit your property":"اپنی پراپرٹی درج کریں","Property title":"پراپرٹی کا عنوان","Enter property title":"پراپرٹی کا عنوان درج کریں","Property type":"پراپرٹی کی قسم","Area / neighborhood":"علاقہ / محلہ","Enter area or neighborhood":"علاقہ یا محلہ درج کریں","Property size":"پراپرٹی کا رقبہ","Size":"رقبہ","Area unit":"رقبے کی اکائی","Unit":"اکائی","Price display":"قیمت دکھانے کا طریقہ","Asking price":"مطالبہ کردہ قیمت","Asking price (PKR)":"مطالبہ کردہ قیمت (روپے)","Property description":"پراپرٹی کی تفصیل","Enter description":"تفصیل درج کریں","Owner name":"مالک کا نام","Owner / landlord contact name":"مالک / مکان مالک کا نام","Phone number":"فون نمبر","Your phone number":"آپ کا فون نمبر","Contact number":"رابطہ نمبر","Your name":"آپ کا نام","Name":"نام","Submitter role":"درخواست گزار کا کردار","Owner":"مالک","Agent":"ایجنٹ","Landlord":"مکان مالک","Choose photos":"تصاویر منتخب کریں","Upload photos":"تصاویر اپ لوڈ کریں","Add photos":"تصاویر شامل کریں","Optional":"اختیاری","Required":"ضروری","Submit":"جمع کروائیں","Submitting...":"جمع ہو رہا ہے...","Cancel":"منسوخ کریں","Close":"بند کریں","Back":"واپس","Back to home":"ہوم پر واپس جائیں","Back to properties":"پراپرٹیز پر واپس جائیں","Home":"ہوم","About":"تعارف","Privacy Policy":"رازداری کی پالیسی","Terms & Conditions":"شرائط و ضوابط","Terms":"شرائط","Privacy":"رازداری","About PlotMark":"پلاٹ مارک کا تعارف","How PlotMark Works":"پلاٹ مارک کیسے کام کرتا ہے؟","Our Mission":"ہمارا مقصد","Our Commitment":"ہمارا عزم","Contact Details":"رابطے کی تفصیلات","Share PlotMark App":"پلاٹ مارک ایپ شیئر کریں","Sponsored":"اشتہار","Featured advertisement":"نمایاں اشتہار","Loading...":"لوڈ ہو رہا ہے...","Please wait...":"براہِ کرم انتظار کریں...","No properties found":"کوئی پراپرٹی نہیں ملی","Try another search or submit a property for review.":"دوبارہ تلاش کریں یا جائزے کے لیے پراپرٹی جمع کروائیں۔","Something went wrong. Please try again.":"کوئی مسئلہ پیش آیا۔ براہِ کرم دوبارہ کوشش کریں۔","Please try again.":"براہِ کرم دوبارہ کوشش کریں۔","Network error.":"نیٹ ورک میں مسئلہ ہے۔","Your submission has been received.":"آپ کی درخواست موصول ہو گئی ہے۔","Your submission will be reviewed before it appears":"آپ کی درخواست شائع ہونے سے پہلے اس کا جائزہ لیا جائے گا","Property unavailable":"پراپرٹی دستیاب نہیں","This listing may no longer be active.":"ممکن ہے یہ لسٹنگ اب فعال نہ ہو۔","Previous":"پچھلا","Next":"اگلا","Page":"صفحہ","of":"میں سے","Showing":"دکھائی جا رہی ہیں","Install PlotMark":"پلاٹ مارک انسٹال کریں","Install":"انسٹال کریں","Install app":"ایپ انسٹال کریں","Add to Home Screen":"ہوم اسکرین پر شامل کریں","Not now":"ابھی نہیں","Learn more":"مزید جانیں","App URL copied.":"ایپ کا لنک کاپی ہو گیا۔","Unable to share app URL.":"ایپ کا لنک شیئر نہیں ہو سکا۔","© PlotMark · Shahdadpur":"© پلاٹ مارک · شہدادپور","PlotMark | Shahdadpur Property Marketplace":"پلاٹ مارک | شہدادپور پراپرٹی مارکیٹ پلیس"});
  Object.assign(englishTranslations,{"پلاٹ مارک":"PlotMark","شہدادپور کی پراپرٹی،":"Property in Shahdadpur,","اب ایک ہی جگہ!":"all in one place!","پراپرٹی درج کریں":"Post Property","فروخت":"Sell","کرایہ":"Rent","تمام پراپرٹیز":"All properties","پراپرٹی تلاش کریں":"Search properties","تلاش کریں":"Search","علاقہ منتخب کریں":"Select area","پراپرٹی کی قسم منتخب کریں":"Select property type","پراپرٹی آئی ڈی درج کریں":"Enter property ID","پراپرٹیز کا مجموعہ":"Property collection","نمایاں پراپرٹیز":"Featured properties","تازہ ترین پراپرٹیز":"Latest properties","تفصیلات دیکھیں":"View details","پراپرٹی کی تفصیلات":"Property details","فروخت کے لیے پراپرٹی":"Property for Sale","کرائے کے لیے پراپرٹی":"Property for Rent","پلاٹ":"Plot","مکان":"House","فلیٹ":"Flat","دکان":"Shop","دفتر":"Office","رہائشی":"Residential","کمرشل":"Commercial","بیڈ رومز":"Bedrooms","باتھ رومز":"Bathrooms","بجلی":"Electricity","گیس":"Gas","پانی":"Water","علاقہ":"Area","قیمت":"Price","تفصیل":"Description","مقام":"Location","تصاویر":"Photos","رابطہ کریں":"Contact","واٹس ایپ پر رابطہ کریں":"Contact on WhatsApp","فون نمبر":"Phone number","آپ کا نام":"Your name","جمع کروائیں":"Submit","منسوخ کریں":"Cancel","بند کریں":"Close","واپس":"Back","ہوم":"Home","تعارف":"About","رازداری کی پالیسی":"Privacy Policy","شرائط و ضوابط":"Terms & Conditions","پلاٹ مارک کا تعارف":"About PlotMark","ہمارا مقصد":"Our Mission","ہمارا عزم":"Our Commitment","رابطے کی تفصیلات":"Contact Details","اشتہار":"Sponsored","لوڈ ہو رہا ہے...":"Loading...","کوئی پراپرٹی نہیں ملی":"No properties found","پچھلا":"Previous","اگلا":"Next","صفحہ":"Page","پراپرٹی کی تفصیل":"Property description","مالک کا نام":"Owner name","رابطہ نمبر":"Contact number","رقبہ":"Size","اکائی":"Unit","مطالبہ کردہ قیمت":"Asking price","مقررہ قیمت":"Exact price","قیمت قابلِ گفت و شنید":"Negotiable","قیمت کے لیے رابطہ کریں":"Contact for Price","پراپرٹی جمع کروائیں":"Submit Property","تصاویر منتخب کریں":"Choose photos","مزید جانیں":"Learn more"});
  Object.assign(translations,{
    'Platform Ka Maqsad':'پلیٹ فارم کا مقصد',
    'Buyers, Sellers, Tenants Aur Landlords Ki Zimmedari':'خریداروں، فروخت کنندگان، کرایہ داروں اور مکان مالکان کی ذمہ داریاں','Responsibilities of Buyers, Sellers, Tenants and Landlords':'خریداروں، فروخت کنندگان، کرایہ داروں اور مکان مالکان کی ذمہ داریاں','Listing Submit Karne Ki Sharaait':'لسٹنگ جمع کروانے کی شرائط','Review Aur Publication':'جائزہ اور اشاعت','Verification Indicators':'تصدیق کے اشاریے','Listing Ki Taza Maloomat':'لسٹنگ کی تازہ معلومات','Ghair-Munasib Istemaal':'غیر مناسب استعمال','Deals Aur Transactions':'معاملات اور لین دین','Sharaait Mein Tabdeeli':'شرائط میں تبدیلی','Aakhri Tareekh-e-Tajdeed':'آخری تاریخِ تجدید','Device Storage Aur Offline Access':'ڈیوائس میں محفوظ معلومات اور آف لائن رسائی','Policy Mein Tabdeeli':'پالیسی میں تبدیلی','Maloomat Ka Istemaal':'معلومات کا استعمال','Public Aur Private Maloomat':'عوامی اور نجی معلومات','Documents Ki Hifazat':'دستاویزات کا تحفظ','Maloomat Ki Hifazat':'معلومات کا تحفظ','Hamara Maqsad':'ہمارا مقصد','Hamara Trust System':'ہمارا اعتماد کا نظام','Hamari Commitment':'ہمارا عزم','Kin Mamlaat Mein Rabta Kar Sakte Hain?':'کن معاملات میں رابطہ کر سکتے ہیں؟','Hamara Paigham':'ہمارا پیغام','PlotMark Kaam Kaise Karta Hai?':'پلاٹ مارک کیسے کام کرتا ہے؟','PlotMark Kya Hai?':'پلاٹ مارک کیا ہے؟','Main tasdeeq karta/karti hoon ke agar meri property PlotMark ke zariye sell hoti hai, to main PlotMark ko property ki final sale price ka ':'میں تصدیق کرتا/کرتی ہوں کہ اگر میری پراپرٹی پلاٹ مارک کے ذریعے فروخت ہوتی ہے تو میں پلاٹ مارک کو پراپرٹی کی حتمی قیمتِ فروخت کا ',' commission ada karne par razamand hoon.':' کمیشن ادا کرنے پر رضامند ہوں۔','Seller Commission Agreement':'فروخت کنندہ کا کمیشن معاہدہ','Description':'تفصیل','Owner / landlord contact name':'مالک / مکان مالک کا نام','Private phone':'ذاتی فون نمبر','Submitter role':'درخواست جمع کروانے والے کا کردار','Photos (up to 3 · max 10 MB each · auto-compressed)':'تصاویر (زیادہ سے زیادہ 3، ہر تصویر 10 ایم بی تک، خودکار طور پر کم سائز کی جائیں گی)'
  });
  Object.assign(translations,{
    "Shahdadpur property marketplace":"شہدادپور کا پراپرٹی پلیٹ فارم",
    "Sell":"فروخت کریں","Rent":"کرائے پر دیں","Post Property":"پراپرٹی درج کریں",
    "Property search":"پراپرٹی تلاش کریں","Explore the market":"مارکیٹ دیکھیں",
    "Property collection":"پراپرٹیز کی فہرست","Explore properties":"پراپرٹیز دیکھیں",
    "All properties":"تمام پراپرٹیز","For sale":"فروخت کے لیے","For rent":"کرائے کے لیے",
    "Area in Shahdadpur":"شہدادپور میں علاقہ","Property type":"پراپرٹی کی قسم","Property ID":"پراپرٹی شناختی نمبر",
    "Property ID:":"پراپرٹی شناختی نمبر:","Enter property ID":"پراپرٹی شناختی نمبر درج کریں",
    "Search":"تلاش کریں","Sort by":"ترتیب دیں","Recent":"تازہ ترین",
    "Price low to high":"کم قیمت سے زیادہ قیمت","Price high to low":"زیادہ قیمت سے کم قیمت",
    "All areas":"تمام علاقے","All types":"تمام اقسام","properties found":"پراپرٹیز ملیں",
    "No properties found":"کوئی پراپرٹی نہیں ملی",
    "Try another search or submit a property for review.":"دوبارہ تلاش کریں یا جائزے کے لیے اپنی پراپرٹی جمع کروائیں۔",
    "Showing ":"دکھائی جا رہی ہیں "," of ":" میں سے "," properties · Page ":" پراپرٹیز · صفحہ ",
    "Previous":"پچھلا","Next":"اگلا","Page ":"صفحہ ","Back to properties":"پراپرٹیز پر واپس جائیں",
    "Property unavailable":"پراپرٹی دستیاب نہیں","This listing may no longer be active.":"ممکن ہے یہ پراپرٹی اب دستیاب نہ ہو۔",
    "No photos available":"تصاویر دستیاب نہیں"," photos":" تصاویر"," photo":" تصویر",
    "Beds":"بیڈ رومز","Baths":"باتھ رومز","Electricity":"بجلی","Gas":"گیس","Water":"پانی",
    "Monthly rent":"ماہانہ کرایہ","Asking price":"مانگی گئی قیمت","At a glance":"مختصر جائزہ",
    "Property overview":"پراپرٹی کا خلاصہ","About this property":"اس پراپرٹی کے بارے میں",
    "Property description":"پراپرٹی کی تفصیل","Reference":"حوالہ","Copy Property ID":"پراپرٹی شناختی نمبر کاپی کریں",
    "Interested in this property?":"کیا آپ اس پراپرٹی میں دلچسپی رکھتے ہیں؟","Get in touch":"رابطہ کریں",
    "Contact PlotMark for the latest price, availability and further details. Your enquiry will include this property’s ID.":"تازہ ترین قیمت، دستیابی اور مزید تفصیلات کے لیے PlotMark سے رابطہ کریں۔ آپ کے پیغام میں اس پراپرٹی کا شناختی نمبر بھی شامل ہوگا۔",
    "Contact on WhatsApp":"واٹس ایپ پر رابطہ کریں","Call PlotMark":"PlotMark کو فون کریں",
    "Email PlotMark":"PlotMark کو ای میل کریں","Your personal contact details remain private.":"آپ کی ذاتی رابطے کی تفصیلات خفیہ رکھی جاتی ہیں۔",
    "Property title":"پراپرٹی کا عنوان","Area / neighborhood":"علاقہ / محلہ","Private address":"نجی پتہ",
    "Size":"رقبہ","Unit":"اکائی","Price display":"قیمت دکھانے کا طریقہ","Asking price (PKR)":"مانگی گئی قیمت (روپے)",
    "Bedrooms":"بیڈ رومز","Bathrooms":"باتھ رومز","Utilities":"سہولیات",
    "Seller Commission Agreement":"فروخت کنندہ کے کمیشن کا معاہدہ",
    "Description":"تفصیل","Owner / landlord contact name":"مالک / مکان مالک کا نام",
    "Private phone":"ذاتی فون نمبر","Submitter role":"درخواست گزار کا کردار",
    "Exact":"مقررہ قیمت","Negotiable":"قیمت پر بات چیت ممکن","Contact for Price":"قیمت معلوم کرنے کے لیے رابطہ کریں",
    "owner":"مالک","agent":"ایجنٹ","landlord":"مکان مالک",
    "Photos (up to 3 · max 10 MB each · auto-compressed)":"تصاویر (زیادہ سے زیادہ 3، ہر تصویر 10 ایم بی تک، خودکار طور پر سائز کم ہوگا)",
    "Submit for review":"جائزے کے لیے جمع کروائیں","Submit":"جمع کروائیں","Cancel":"منسوخ کریں",
    "Please complete all required fields correctly.":"براہِ کرم تمام ضروری خانے درست طریقے سے پُر کریں۔",
    "Please select Property for Sale or Property for Rent.":"براہِ کرم فروخت یا کرائے کے لیے پراپرٹی منتخب کریں۔",
    "Selected property category is not supported for this listing type.":"منتخب کردہ پراپرٹی کی قسم اس لسٹنگ کے لیے دستیاب نہیں۔",
    "Property title must be between 5 and 120 characters.":"پراپرٹی کا عنوان 5 سے 120 حروف کے درمیان ہونا چاہیے۔",
    "Please enter a valid area / neighborhood (maximum 100 characters).":"براہِ کرم درست علاقہ یا محلہ درج کریں (زیادہ سے زیادہ 100 حروف)۔",
    "Property size must be greater than zero.":"پراپرٹی کا رقبہ صفر سے زیادہ ہونا چاہیے۔",
    "Please select a valid area unit.":"براہِ کرم رقبے کی درست اکائی منتخب کریں۔",
    "Please select a valid price display option.":"براہِ کرم قیمت دکھانے کا درست طریقہ منتخب کریں۔",
    "Enter a valid price, or select Contact for Price.":"درست قیمت درج کریں یا قیمت معلوم کرنے کے لیے رابطے کا انتخاب کریں۔",
    "Property ID copied":"پراپرٹی شناختی نمبر کاپی ہو گیا",
    "Copy is not available in this browser.":"اس براؤزر میں کاپی کرنے کی سہولت دستیاب نہیں۔",
    "Contact PlotMark for more information about this property.":"اس پراپرٹی کے بارے میں مزید معلومات کے لیے PlotMark سے رابطہ کریں۔",
    "Call PlotMark · ":"PlotMark کو فون کریں · ","Email PlotMark":"PlotMark کو ای میل کریں",
    "App URL copied.":"ایپ کا لنک کاپی ہو گیا۔","Unable to share app URL.":"ایپ کا لنک شیئر نہیں ہو سکا۔",
    "Add PlotMark to your Home Screen for quick access.":"فوری رسائی کے لیے PlotMark کو اپنی ہوم اسکرین پر شامل کریں۔",
    "Install steps":"انسٹال کرنے کا طریقہ","Not now":"ابھی نہیں","Got it":"سمجھ گیا",
    "Sponsored":"اشتہار","Featured":"نمایاں","No image":"تصویر موجود نہیں",
    "Rs. ":"روپے "," / sq ft":" فی مربع فٹ",
    "sq ft":"مربع فٹ","sq yd":"مربع گز","marla":"مرلہ","kanal":"کنال","acre":"ایکڑ",
    "Property":"پراپرٹی","House":"مکان","Flat":"فلیٹ","Shop":"دکان","Office":"دفتر",
    "Residential":"رہائشی","Commercial":"کمرشل","Plot":"پلاٹ",
    "Contact Verified":"رابطہ تصدیق شدہ","Documents Verified":"دستاویزات تصدیق شدہ","Physical Visit":"موقع پر معائنہ",
    "Live catalogue is unavailable. Showing the static published catalogue.":"تازہ فہرست دستیاب نہیں۔ پہلے سے محفوظ شدہ شائع شدہ فہرست دکھائی جا رہی ہے۔",
    "Live property listings could not be loaded. Please check your connection and try again.":"پراپرٹی کی تازہ فہرست لوڈ نہیں ہو سکی۔ انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔",
    "Marketplace data could not be loaded. Please check your connection and try again.":"مارکیٹ کی معلومات لوڈ نہیں ہو سکیں۔ انٹرنیٹ کنکشن چیک کر کے دوبارہ کوشش کریں۔",
    "You are offline. Showing up to 200 of the most recently saved public listings from ":"آپ آف لائن ہیں۔ حال ہی میں محفوظ کی گئی زیادہ سے زیادہ 200 عوامی پراپرٹیز دکھائی جا رہی ہیں، تاریخ: ",
    ". Prices and availability may have changed; contact PlotMark to confirm.":"۔ قیمت اور دستیابی تبدیل ہو سکتی ہے؛ تصدیق کے لیے PlotMark سے رابطہ کریں۔"
  });
  Object.assign(translations,{
    "Description cannot exceed 3,000 characters.":"تفصیل 3,000 حروف سے زیادہ نہیں ہونی چاہیے۔",
    "Owner / landlord name must be between 2 and 120 characters.":"مالک یا مکان مالک کا نام 2 سے 120 حروف کے درمیان ہونا چاہیے۔",
    "Owner / landlord ka valid phone number enter karein.":"مالک یا مکان مالک کا درست فون نمبر درج کریں۔",
    "Please select a valid submitter role.":"براہِ کرم درخواست گزار کا درست کردار منتخب کریں۔",
    "Bedrooms are only allowed for House, Flat or Residential properties.":"بیڈ رومز کی تفصیل صرف مکان، فلیٹ یا رہائشی پراپرٹی کے لیے درج کی جا سکتی ہے۔",
    "Bathrooms are not allowed for Plot properties.":"پلاٹ کی پراپرٹی کے لیے باتھ رومز کی تفصیل درج نہیں کی جا سکتی۔",
    "Please select valid utility options.":"براہِ کرم درست سہولیات منتخب کریں۔",
    "Property Sale submit karne ke liye Seller Commission Agreement par razamandi dena zaroori hai.":"فروخت کے لیے پراپرٹی جمع کروانے کی خاطر فروخت کنندہ کے کمیشن معاہدے سے اتفاق کرنا ضروری ہے۔",
    "Please select at most 3 photos.":"براہِ کرم زیادہ سے زیادہ 3 تصاویر منتخب کریں۔",
    "Choose JPEG, PNG or WebP photos up to 10 MB each.":"براہِ کرم JPEG، PNG یا WebP فارمیٹ کی تصاویر منتخب کریں۔ ہر تصویر کا سائز 10 ایم بی تک ہو سکتا ہے۔"
  });
  Object.assign(translations,{
    'PlotMark Ke Baare Mein':'پلاٹ مارک کا تعارف',
    'PlotMark Se Rabta Karein':'پلاٹ مارک سے رابطہ کریں',
    'PlotMark Kya Hai?':'پلاٹ مارک کیا ہے؟',
    'PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.':'پلاٹ مارک کا مقصد شہدادپور میں پراپرٹی تلاش کرنے اور اپنی پراپرٹی کی فہرست جمع کروانے کے لیے ایک آسان اور منظم ذریعہ فراہم کرنا ہے۔',
    'Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.':'ہم چاہتے ہیں کہ خریداروں، فروخت کنندگان، کرایہ داروں اور مکان مالکان کو پراپرٹی سے متعلق معلومات ایک ہی جگہ ملیں اور وہ اپنی ضرورت کے مطابق رابطہ کر سکیں۔',
    'Property owner ya authorized person apni property ki details submit karta hai.':'پراپرٹی کا مالک یا اس کا مجاز نمائندہ اپنی پراپرٹی کی تفصیلات جمع کرواتا ہے۔',
    'PlotMark ki team di gayi maloomat aur listing ka review karti hai.':'پلاٹ مارک کی ٹیم فراہم کردہ معلومات اور پراپرٹی کی تفصیلات کا جائزہ لیتی ہے۔',
    'Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.':'دلچسپی رکھنے والے افراد پراپرٹی کی تفصیلات دیکھ کر مزید معلومات کے لیے رابطہ کر سکتے ہیں۔',
    'Contact Verified':'رابطے کی تصدیق مکمل',
    'Documents Verified':'دستاویزات کی تصدیق مکمل',
    'Physical Visit':'موقع پر معائنہ',
    'Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.':'ہم پراپرٹیز کی تفصیلات کو منظم رکھنے، غلط یا گمراہ کن معلومات کی شکایات کا جائزہ لینے اور صارفین کو واضح معلومات فراہم کرنے کی کوشش کرتے ہیں۔ پراپرٹی کے بارے میں حتمی فیصلہ کرنے سے پہلے ضروری تصدیق خود بھی کر لیں۔',
    'Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.':'اگر آپ کو پراپرٹی کی خرید و فروخت، کرائے، تفصیلات جمع کروانے، تصدیق یا کسی دوسرے معاملے میں مدد درکار ہو تو پلاٹ مارک کی ٹیم سے رابطہ کریں۔',
    'Property sale ya rent ki maloomat':'پراپرٹی کی خرید و فروخت یا کرائے سے متعلق معلومات',
    'Apni property ki listing submit karna':'اپنی پراپرٹی کی تفصیلات جمع کروانا',
    'Listing mein correction ya update karwana':'پراپرٹی کی تفصیلات میں درستگی یا تبدیلی کروانا',
    'Verification se mutalliq sawalat':'تصدیق سے متعلق سوالات',
    'Ghalat ya gumrah-kun listing report karna':'غلط یا گمراہ کن پراپرٹی کی اطلاع دینا',
    'Technical masla, feedback ya general complaint':'تکنیکی مسئلہ، رائے یا عمومی شکایت',
    'Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.':'آپ کی رائے اور تجاویز ہمارے لیے اہم ہیں۔ اپنا سوال یا مسئلہ واضح طور پر بیان کریں تاکہ ہماری ٹیم آپ کی رہنمائی کر سکے۔',
    'Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.':'یہ رازداری کی پالیسی بتاتی ہے کہ پلاٹ مارک پر پراپرٹی جمع کرواتے یا پلیٹ فارم استعمال کرتے وقت کون سی معلومات حاصل کی جا سکتی ہیں اور انہیں کس مقصد کے لیے استعمال کیا جاتا ہے۔',
    'Platform par aapka naam aur rabta details, property ki maloomat aur location, property ki tasaveer, verification ke liye diye gaye documents aur aapki taraf se di gayi mazeed maloomat li ja sakti hain.':'پلیٹ فارم پر آپ کا نام اور رابطے کی تفصیلات، پراپرٹی کی معلومات اور مقام، پراپرٹی کی تصاویر، تصدیق کے لیے فراہم کردہ دستاویزات اور آپ کی جانب سے دی گئی دیگر معلومات حاصل کی جا سکتی ہیں۔',
    'Di gayi maloomat listing tayyar karne, submission ka review karne, zaroorat par aapse rabta karne, verification process aur platform ko behtar banane ke liye istemal ho sakti hai.':'فراہم کردہ معلومات پراپرٹی کی تفصیلات تیار کرنے، درخواست کا جائزہ لینے، ضرورت پڑنے پر آپ سے رابطہ کرنے، تصدیق کے عمل اور پلیٹ فارم کو بہتر بنانے کے لیے استعمال کی جا سکتی ہیں۔',
    'Approved listing mein property ki munasib details, area aur property ki tasaveer show ho sakti hain. Owner ya submitter ki zaati rabta maloomat public listing ka hissa nahi hoti.':'منظور شدہ پراپرٹی میں مناسب تفصیلات، علاقہ اور تصاویر دکھائی جا سکتی ہیں۔ مالک یا درخواست گزار کی ذاتی رابطے کی معلومات عوامی فہرست میں شامل نہیں کی جاتیں۔',
    'Verification ke liye diye gaye documents ko public listing ka hissa nahi banaya jata.':'تصدیق کے لیے فراہم کردہ دستاویزات عوامی پراپرٹی کی تفصیلات میں شامل نہیں کی جاتیں۔',
    'PlotMark munasib ehtiyati iqdamat ke zariye di gayi maloomat ko ghair-mutaliqa rasai ya ghalat istemaal se bachane ki koshish karta hai. Internet par data transfer ya storage ki mukammal security ki guarantee nahi di ja sakti.':'پلاٹ مارک مناسب حفاظتی اقدامات کے ذریعے فراہم کردہ معلومات کو غیر متعلقہ رسائی اور غلط استعمال سے محفوظ رکھنے کی کوشش کرتا ہے۔ انٹرنیٹ پر معلومات کی ترسیل یا محفوظ رکھنے کے عمل کی مکمل حفاظت کی ضمانت نہیں دی جا سکتی۔',
    'Aap apni di hui maloomat mein correction ya deletion ki darkhwast PlotMark team ko bhej sakte hain. Darkhwast ka jaiza le kar munasib karwai ki jayegi; kuch records zaroori operational ya qanooni wajah se mehfooz rakhne par sakte hain.':'آپ اپنی فراہم کردہ معلومات میں درستگی یا انہیں حذف کرنے کی درخواست پلاٹ مارک کی ٹیم کو بھیج سکتے ہیں۔ درخواست کا جائزہ لے کر مناسب کارروائی کی جائے گی؛ تاہم کچھ ریکارڈ ضروری انتظامی یا قانونی وجوہات کی بنا پر محفوظ رکھنا پڑ سکتے ہیں۔',
    'PlotMark saved properties, app install preferences aur offline access ke liye public listing details aur property photos aapke browser ya device par locally store kar sakta hai. Yeh local public data PlotMark ko aapki personal activity ke taur par upload nahi hota. Aap browser ya app storage clear kar ke isay remove kar sakte hain.':'پلاٹ مارک محفوظ شدہ پراپرٹیز، ایپ کی تنصیب کی ترجیحات اور انٹرنیٹ کے بغیر رسائی کے لیے عوامی پراپرٹی کی تفصیلات اور تصاویر آپ کے براؤزر یا ڈیوائس میں محفوظ کر سکتا ہے۔ یہ عوامی معلومات آپ کی ذاتی سرگرمی کے طور پر پلاٹ مارک کو ارسال نہیں کی جاتیں۔ آپ براؤزر یا ایپ کا محفوظ شدہ ڈیٹا صاف کر کے انہیں ہٹا سکتے ہیں۔',
    'PlotMark zaroorat ke mutabiq is policy ko update kar sakta hai. Nayi policy isi page par publish ki jayegi.':'پلاٹ مارک ضرورت کے مطابق اس پالیسی میں تبدیلی کر سکتا ہے۔ نئی پالیسی اسی صفحے پر شائع کی جائے گی۔',
    'PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.':'پلاٹ مارک استعمال کرنے، پراپرٹی کی تفصیلات جمع کروانے یا کسی پراپرٹی کے بارے میں رابطہ کرنے سے پہلے ان شرائط کو پڑھ لیں۔',
    'PlotMark Shahdadpur mein property for sale aur property for rent ki listings dekhne aur submit karne ka zariya hai.':'پلاٹ مارک شہدادپور میں فروخت اور کرائے کے لیے دستیاب پراپرٹیز دیکھنے اور اپنی پراپرٹی کی تفصیلات جمع کروانے کا ذریعہ ہے۔',
    'Submitter ko property ki durust, mukammal aur taza maloomat deni chahiye. Aisi property submit na karein jiske liye aap authorized na hon. Ghalat, na-mukammal ya gumrah-kun maloomat par mabni listing ko review ke dauran roka ya reject kiya ja sakta hai.':'درخواست گزار کو پراپرٹی کی درست، مکمل اور تازہ معلومات فراہم کرنی چاہییں۔ ایسی پراپرٹی کی تفصیلات جمع نہ کروائیں جس کے لیے آپ مجاز نہیں ہیں۔ غلط، نامکمل یا گمراہ کن معلومات کی بنیاد پر دی گئی پراپرٹی کو جانچ کے دوران روک یا مسترد کیا جا سکتا ہے۔',
    'Har submission review ke marhalay se guzarti hai. PlotMark listing ko approve aur publish, reject, inactive ya zaroorat par remove kar sakta hai. Listing submit karne se uski publication ki guarantee nahi hoti.':'ہر درخواست جانچ کے مرحلے سے گزرتی ہے۔ پلاٹ مارک پراپرٹی کی تفصیلات منظور کر کے شائع، مسترد، غیر فعال یا ضرورت پڑنے پر حذف کر سکتا ہے۔ تفصیلات جمع کروانے سے ان کی اشاعت کی ضمانت نہیں ہوتی۔',
    'Contact Verified, Documents Verified aur Physical Visit ke indicators sirf unhi checks ko zahir karte hain jo PlotMark ne mukammal kiye hon. Yeh kisi property ki qanooni haisiyat, ownership, title, condition ya transaction ki mukammal guarantee nahi hain.':'رابطے کی تصدیق، دستاویزات کی تصدیق اور موقع پر معائنے کے نشانات صرف ان جانچ کے مراحل کو ظاہر کرتے ہیں جو پلاٹ مارک نے مکمل کیے ہوں۔ یہ کسی پراپرٹی کی قانونی حیثیت، ملکیت، کاغذات، حالت یا لین دین کی مکمل ضمانت نہیں ہیں۔',
    'Har user ko doosri party ki identity, authority, property documents, ownership, condition, availability aur tamam zaroori details apni tasalli ke mutabiq verify karni chahiye. Kisi bhi agreement ya payment se pehle munasib ehtiyat karein.':'ہر صارف کو دوسری پارٹی کی شناخت، اختیار، پراپرٹی کے کاغذات، ملکیت، حالت، دستیابی اور تمام ضروری تفصیلات کی خود تسلی کرنی چاہیے۔ کسی بھی معاہدے یا ادائیگی سے پہلے مناسب احتیاط کریں۔',
    'Property owner ya submitter ko property ke sold, leased, unavailable ya kisi bhi relevant status change ki ittila PlotMark ko deni chahiye. Purani ya ghalat maloomat report ki ja sakti hai.':'پراپرٹی کے مالک یا درخواست گزار کو پراپرٹی فروخت ہونے، کرائے پر دیے جانے، دستیاب نہ رہنے یا اس کی حالت میں کسی اہم تبدیلی کی اطلاع پلاٹ مارک کو دینی چاہیے۔ پرانی یا غلط معلومات کی شکایت کی جا سکتی ہے۔',
    'Fraud, spam, fake listings, kisi doosre ki zaati maloomat ka ghair-mujaz istemaal, ya platform ko nuqsan pohanchane wali activity ki ijazat nahi.':'دھوکا دہی، غیر ضروری پیغامات، جعلی پراپرٹیز، کسی دوسرے کی ذاتی معلومات کا غیر مجاز استعمال یا پلیٹ فارم کو نقصان پہنچانے والی سرگرمی کی اجازت نہیں ہے۔',
    'Property ke mutalliq final inspection, negotiation, agreement, payment aur transaction ka faisla mutaliqa parties ki zimmedari hai. Kisi bhi deal ko final karne se pehle tamam zaroori tasdeeq aur qanooni mashwara hasil karein.':'پراپرٹی کا حتمی معائنہ، قیمت پر بات چیت، معاہدہ، ادائیگی اور لین دین کا فیصلہ متعلقہ فریقین کی ذمہ داری ہے۔ کسی بھی معاملے کو حتمی شکل دینے سے پہلے تمام ضروری تصدیق اور قانونی مشورہ حاصل کریں۔',
    'PlotMark waqtan-fawaqtan in sharaait ko update kar sakta hai. Updated sharaait isi page par publish ki jayengi.':'پلاٹ مارک وقتاً فوقتاً ان شرائط میں تبدیلی کر سکتا ہے۔ نئی شرائط اسی صفحے پر شائع کی جائیں گی۔',
    'Contact Details':'رابطے کی تفصیلات',
    'WhatsApp Par Rabta Karein':'واٹس ایپ پر رابطہ کریں',
    'Contact details filhal dastiyab nahi hain.':'رابطے کی تفصیلات فی الحال دستیاب نہیں ہیں۔',
    'House near Usmania Masjid':'عثمانیہ مسجد کے قریب گھر',
    'House Near Usmania Masjid':'عثمانیہ مسجد کے قریب گھر',
    'house near usmania masjid':'عثمانیہ مسجد کے قریب گھر',
    'Shop in Hala Chowk':'ہالا چوک میں دکان',
    'Shop In Hala Chowk':'ہالا چوک میں دکان',
    'Shop main Hala chok':'ہالا چوک میں دکان',
    'shop main hala chok':'ہالا چوک میں دکان',
    'Shop in Hala Chok':'ہالا چوک میں دکان',
    'shop in hala chok':'ہالا چوک میں دکان'
  });
  Object.assign(translations,{
    'Privacy Policy':'رازداری کی پالیسی',
    'Terms & Conditions':'استعمال کی شرائط',
    'PlotMark Shahdadpur ke liye aik property platform hai jahan log property for sale aur property for rent ki listings dekh sakte hain. Aap yahan apni property sale ke liye list kar sakte hain ya rent par de sakte hain.':'پلاٹ مارک شہدادپور میں پراپرٹی کی خرید و فروخت اور کرائے کے لیے تفصیلات دیکھنے اور اپنی پراپرٹی درج کروانے کا پلیٹ فارم ہے۔',
    'PlotMark Ke Baare Mein':'پلاٹ مارک کا تعارف',
    'PlotMark Se Rabta Karein':'پلاٹ مارک سے رابطہ کریں',
    'Hamara Maqsad':'ہمارا مقصد',
    'PlotMark Kaam Kaise Karta Hai?':'پلاٹ مارک کیسے کام کرتا ہے؟',
    'Hamara Trust System':'ہمارا تصدیقی نظام',
    'Hamari Commitment':'ہماری یقین دہانی',
    'Kin Mamlaat Mein Rabta Kar Sakte Hain?':'کن معاملات میں رابطہ کر سکتے ہیں؟',
    'Hamara Paigham':'ہمارا پیغام',
    'Kaunsi Maloomat Li Ja Sakti Hai?':'کون سی معلومات حاصل کی جا سکتی ہیں؟',
    'Maloomat Ka Istemaal':'معلومات کا استعمال',
    'Public Aur Private Maloomat':'عوامی اور نجی معلومات',
    'Documents Ki Hifazat':'دستاویزات کا تحفظ',
    'Maloomat Ki Hifazat':'معلومات کا تحفظ',
    'Correction Ya Deletion Ki Darkhwast':'درستگی یا حذف کرنے کی درخواست',
    'Device Storage Aur Offline Access':'ڈیوائس میں محفوظ معلومات اور آف لائن رسائی',
    'Policy Mein Tabdeeli':'پالیسی میں تبدیلی',
    'Aakhri Tareekh-e-Tajdeed':'آخری بار تازہ کرنے کی تاریخ',
    'Platform Ka Maqsad':'پلیٹ فارم کا مقصد',
    'Listing Submit Karne Ki Sharaait':'پراپرٹی درج کروانے کی شرائط',
    'Review Aur Publication':'جانچ اور اشاعت',
    'Verification Indicators':'تصدیق کے نشانات',
    'Buyers, Sellers, Tenants Aur Landlords Ki Zimmedari':'خریداروں، فروخت کنندگان، کرایہ داروں اور مالکان کی ذمہ داریاں',
    'Listing Ki Taza Maloomat':'پراپرٹی کی تازہ معلومات',
    'Ghair-Munasib Istemaal':'غلط استعمال',
    'Deals Aur Transactions':'معاملات اور لین دین',
    'Sharaait Mein Tabdeeli':'شرائط میں تبدیلی',
    'Contact Details':'رابطے کی تفصیلات',
    'Janipura':'جانی پورہ','janipura':'جانی پورہ','JANIPURA':'جانی پورہ',
    'Hala Chok':'ہالا چوک','hala chok':'ہالا چوک','Hala chok':'ہالا چوک','HALA CHOK':'ہالا چوک',
    'Hala Chowk':'ہالا چوک','hala chowk':'ہالا چوک','Hala chowk':'ہالا چوک',
    'Shahdadpur':'شہدادپور','shahdadpur':'شہدادپور',
    'Janipura, Shahdadpur':'جانی پورہ، شہدادپور',
    'Janipura Shahdadpur':'جانی پورہ، شہدادپور',
    'Hala Chok, Shahdadpur':'ہالا چوک، شہدادپور',
    'Hala Chowk, Shahdadpur':'ہالا چوک، شہدادپور',
    'Hala Chok Shahdadpur':'ہالا چوک، شہدادپور',
    'Hala Chowk Shahdadpur':'ہالا چوک، شہدادپور',
    'House near Usmania Masjid':'عثمانیہ مسجد کے قریب گھر',
    'House Near Usmania Masjid':'عثمانیہ مسجد کے قریب گھر',
    'house near usmania masjid':'عثمانیہ مسجد کے قریب گھر',
    'HOUSE NEAR USMANIA MASJID':'عثمانیہ مسجد کے قریب گھر',
    'Shop in Hala Chowk':'ہالا چوک میں دکان',
    'Shop In Hala Chowk':'ہالا چوک میں دکان',
    'shop in hala chowk':'ہالا چوک میں دکان',
    'Shop main Hala chok':'ہالا چوک میں دکان',
    'shop main hala chok':'ہالا چوک میں دکان',
    'Shop in Hala Chok':'ہالا چوک میں دکان',
    'shop in hala chok':'ہالا چوک میں دکان'
  });
  Object.assign(translations,{
    'Plot for Sale':'فروخت کے لیے پلاٹ','House for Sale':'فروخت کے لیے گھر','Flat for Sale':'فروخت کے لیے فلیٹ','Shop for Sale':'فروخت کے لیے دکان','Office for Sale':'فروخت کے لیے دفتر','Residential for Sale':'فروخت کے لیے رہائشی پراپرٹی','Commercial for Sale':'فروخت کے لیے کمرشل پراپرٹی','Property for Sale':'فروخت کے لیے پراپرٹی',
    'Plot for Rent':'کرائے کے لیے پلاٹ','House for Rent':'کرائے کے لیے گھر','Flat for Rent':'کرائے کے لیے فلیٹ','Shop for Rent':'کرائے کے لیے دکان','Office for Rent':'کرائے کے لیے دفتر','Residential for Rent':'کرائے کے لیے رہائشی پراپرٹی','Commercial for Rent':'کرائے کے لیے کمرشل پراپرٹی','Property for Rent':'کرائے کے لیے پراپرٹی'
  });
  Object.assign(translations,{
    'PlotMark Ke Baare Mein':'پلاٹ مارک کے بارے میں',
    'PlotMark Shahdadpur ke liye aik property platform hai jahan log property for sale aur property for rent ki listings dekh sakte hain. Aap yahan apni property sale ke liye list kar sakte hain ya rent par de sakte hain.':'پلاٹ مارک شہدادپور کے لیے ایک پراپرٹی پلیٹ فارم ہے جہاں لوگ فروخت اور کرائے کے لیے پراپرٹیز کی فہرستیں دیکھ سکتے ہیں۔ آپ یہاں اپنی پراپرٹی فروخت یا کرائے کے لیے درج کر سکتے ہیں۔',
    'PlotMark Kya Hai?':'پلاٹ مارک کیا ہے؟',
    'PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.':'پلاٹ مارک کا مقصد شہدادپور میں پراپرٹی تلاش کرنے اور اپنی پراپرٹی کی فہرست جمع کروانے کا ایک آسان اور منظم ذریعہ فراہم کرنا ہے۔',
    'Hamara Maqsad':'ہمارا مقصد',
    'Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.':'ہم چاہتے ہیں کہ خریداروں، فروخت کنندگان، کرایہ داروں اور مالک مکان کو پراپرٹی سے متعلق معلومات ایک جگہ مل سکیں اور وہ اپنی ضرورت کے مطابق رابطہ کر سکیں۔',
    'PlotMark Kaam Kaise Karta Hai?':'پلاٹ مارک کیسے کام کرتا ہے؟',
    'Property owner ya authorized person apni property ki details submit karta hai.':'پراپرٹی کا مالک یا مجاز شخص اپنی پراپرٹی کی تفصیلات جمع کرواتا ہے۔',
    'PlotMark ki team di gayi maloomat aur listing ka review karti hai.':'پلاٹ مارک کی ٹیم فراہم کردہ معلومات اور پراپرٹی کی فہرست کا جائزہ لیتی ہے۔',
    'Review aur approval ke baad listing app par show hoti hai.':'جائزے اور منظوری کے بعد پراپرٹی کی فہرست ایپ پر دکھائی جاتی ہے۔',
    'Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.':'دلچسپی رکھنے والے افراد پراپرٹی کی فہرست دیکھ کر مزید معلومات کے لیے رابطہ کر سکتے ہیں۔',
    'Hamara Trust System':'ہمارا تصدیقی نظام',
    'Hamari Commitment':'ہمارا عزم',
    'Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.':'ہم پراپرٹی کی فہرستوں کو منظم رکھنے، غلط یا گمراہ کن معلومات کی رپورٹس کا جائزہ لینے اور صارفین کو واضح معلومات فراہم کرنے کی کوشش کرتے ہیں۔ پراپرٹی کے بارے میں حتمی فیصلہ کرنے سے پہلے ضروری تصدیق خود بھی کریں۔',
    'PlotMark Se Rabta Karein':'پلاٹ مارک سے رابطہ کریں',
    'Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.':'اگر آپ کو پراپرٹی کی خرید و فروخت یا کرائے، پراپرٹی کی فہرست جمع کروانے، تصدیق یا کسی دوسرے مسئلے میں مدد چاہیے تو پلاٹ مارک کی ٹیم سے رابطہ کریں۔',
    'Kin Mamlaat Mein Rabta Kar Sakte Hain?':'کن معاملات میں رابطہ کر سکتے ہیں؟',
    'Property sale ya rent ki maloomat':'پراپرٹی کی خرید و فروخت یا کرائے سے متعلق معلومات',
    'Apni property ki listing submit karna':'اپنی پراپرٹی کی فہرست جمع کروانا',
    'Listing mein correction ya update karwana':'پراپرٹی کی فہرست میں درستگی یا تبدیلی کروانا',
    'Verification se mutalliq sawalat':'تصدیق سے متعلق سوالات',
    'Ghalat ya gumrah-kun listing report karna':'غلط یا گمراہ کن پراپرٹی کی فہرست کی رپورٹ کرنا',
    'Technical masla, feedback ya general complaint':'تکنیکی مسئلہ، رائے یا عمومی شکایت',
    'Hamara Paigham':'ہمارا پیغام',
    'Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.':'آپ کی رائے اور تجاویز ہمارے لیے اہم ہیں۔ اپنا سوال یا مسئلہ واضح انداز میں بیان کریں تاکہ ہماری ٹیم آپ کی رہنمائی کر سکے۔',
    'Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.':'یہ رازداری کی پالیسی بتاتی ہے کہ پلاٹ مارک پر پراپرٹی جمع کرواتے اور پلیٹ فارم استعمال کرتے وقت کون سی معلومات حاصل کی جا سکتی ہیں اور انہیں کس مقصد کے لیے استعمال کیا جاتا ہے۔',
    'Kaunsi Maloomat Li Ja Sakti Hai?':'کون سی معلومات حاصل کی جا سکتی ہیں؟',
    'Platform par aapka naam aur rabta details, property ki maloomat aur location, property ki tasaveer, verification ke liye diye gaye documents aur aapki taraf se di gayi mazeed maloomat li ja sakti hain.':'پلیٹ فارم پر آپ کا نام اور رابطے کی تفصیلات، پراپرٹی کی معلومات اور مقام، پراپرٹی کی تصاویر، تصدیق کے لیے فراہم کردہ دستاویزات اور آپ کی جانب سے دی گئی اضافی معلومات حاصل کی جا سکتی ہیں۔',
    'Maloomat Ka Istemaal':'معلومات کا استعمال',
    'Di gayi maloomat listing tayyar karne, submission ka review karne, zaroorat par aapse rabta karne, verification process aur platform ko behtar banane ke liye istemal ho sakti hai.':'فراہم کردہ معلومات پراپرٹی کی فہرست تیار کرنے، جمع کروائی گئی درخواست کا جائزہ لینے، ضرورت پڑنے پر آپ سے رابطہ کرنے، تصدیقی عمل اور پلیٹ فارم کو بہتر بنانے کے لیے استعمال ہو سکتی ہیں۔',
    'Public Aur Private Maloomat':'عوامی اور نجی معلومات',
    'Approved listing mein property ki munasib details, area aur property ki tasaveer show ho sakti hain. Owner ya submitter ki zaati rabta maloomat public listing ka hissa nahi hoti.':'منظور شدہ فہرست میں پراپرٹی کی مناسب تفصیلات، علاقہ اور تصاویر دکھائی جا سکتی ہیں۔ مالک یا درخواست جمع کروانے والے کی ذاتی رابطہ معلومات عوامی فہرست کا حصہ نہیں ہوتیں۔',
    'Maloomat Ki Hifazat':'معلومات کا تحفظ',
    'PlotMark munasib ehtiyati iqdamat ke zariye di gayi maloomat ko ghair-mutaliqa rasai ya ghalat istemaal se bachane ki koshish karta hai. Internet par data transfer ya storage ki mukammal security ki guarantee nahi di ja sakti.':'پلاٹ مارک مناسب حفاظتی اقدامات کے ذریعے فراہم کردہ معلومات کو غیر متعلقہ رسائی یا غلط استعمال سے بچانے کی کوشش کرتا ہے۔ انٹرنیٹ پر ڈیٹا کی منتقلی یا ذخیرہ کرنے کی مکمل حفاظت کی ضمانت نہیں دی جا سکتی۔',
    'Correction Ya Deletion Ki Darkhwast':'معلومات میں درستگی یا حذف کرنے کی درخواست',
    'Aap apni di hui maloomat mein correction ya deletion ki darkhwast PlotMark team ko bhej sakte hain. Darkhwast ka jaiza le kar munasib karwai ki jayegi; kuch records zaroori operational ya qanooni wajah se mehfooz rakhne par sakte hain.':'آپ اپنی فراہم کردہ معلومات میں درستگی یا انہیں حذف کرنے کی درخواست پلاٹ مارک کی ٹیم کو بھیج سکتے ہیں۔ درخواست کا جائزہ لے کر مناسب کارروائی کی جائے گی؛ بعض ریکارڈ ضروری انتظامی یا قانونی وجوہات کی بنا پر محفوظ رکھنا پڑ سکتے ہیں۔',
    'Device Storage Aur Offline Access':'ڈیوائس میں محفوظ کرنا اور آف لائن استعمال',
    'PlotMark saved properties, app install preferences aur offline access ke liye public listing details aur property photos aapke browser ya device par locally store kar sakta hai. Yeh local public data PlotMark ko aapki personal activity ke taur par upload nahi hota. Aap browser ya app storage clear kar ke isay remove kar sakte hain.':'پلاٹ مارک محفوظ کردہ پراپرٹیز، ایپ انسٹال کرنے کی ترجیحات اور آف لائن استعمال کے لیے عوامی فہرستوں کی تفصیلات اور پراپرٹی کی تصاویر آپ کے براؤزر یا ڈیوائس میں محفوظ کر سکتا ہے۔ یہ مقامی طور پر محفوظ عوامی ڈیٹا آپ کی ذاتی سرگرمی کے طور پر پلاٹ مارک کو اپ لوڈ نہیں ہوتا۔ آپ براؤزر یا ایپ کی اسٹوریج صاف کر کے اسے ہٹا سکتے ہیں۔',
    'Policy Mein Tabdeeli':'پالیسی میں تبدیلی',
    'PlotMark zaroorat ke mutabiq is policy ko update kar sakta hai. Nayi policy isi page par publish ki jayegi.':'پلاٹ مارک ضرورت کے مطابق اس پالیسی کو اپ ڈیٹ کر سکتا ہے۔ نئی پالیسی اسی صفحے پر شائع کی جائے گی۔',
    'Aakhri Tareekh-e-Tajdeed':'آخری تاریخِ تجدید',
    'PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.':'پلاٹ مارک استعمال کرنے، پراپرٹی کی فہرست جمع کروانے یا کسی فہرست کے ذریعے رابطہ کرنے سے پہلے یہ شرائط پڑھ لیں۔',
    'Platform Ka Maqsad':'پلیٹ فارم کا مقصد',
    'PlotMark Shahdadpur mein property for sale aur property for rent ki listings dekhne aur submit karne ka zariya hai.':'پلاٹ مارک شہدادپور میں فروخت اور کرائے کے لیے پراپرٹیز کی فہرستیں دیکھنے اور جمع کروانے کا ذریعہ ہے۔',
    'Listing Submit Karne Ki Sharaait':'پراپرٹی کی فہرست جمع کروانے کی شرائط',
    'Submitter ko property ki durust, mukammal aur taza maloomat deni chahiye. Aisi property submit na karein jiske liye aap authorized na hon. Ghalat, na-mukammal ya gumrah-kun maloomat par mabni listing ko review ke dauran roka ya reject kiya ja sakta hai.':'درخواست جمع کروانے والے کو پراپرٹی کی درست، مکمل اور تازہ معلومات دینی چاہییں۔ ایسی پراپرٹی جمع نہ کروائیں جس کے لیے آپ مجاز نہ ہوں۔ غلط، نامکمل یا گمراہ کن معلومات پر مبنی فہرست کو جائزے کے دوران روکا یا مسترد کیا جا سکتا ہے۔',
    'Review Aur Publication':'جائزہ اور اشاعت',
    'Har submission review ke marhalay se guzarti hai. PlotMark listing ko approve aur publish, reject, inactive ya zaroorat par remove kar sakta hai. Listing submit karne se uski publication ki guarantee nahi hoti.':'ہر درخواست جائزے کے مرحلے سے گزرتی ہے۔ پلاٹ مارک ضرورت کے مطابق فہرست کو منظور اور شائع، مسترد، غیر فعال یا حذف کر سکتا ہے۔ فہرست جمع کروانے سے اس کی اشاعت کی ضمانت نہیں ہوتی۔',
    'Verification Indicators':'تصدیق کے نشانات',
    'Contact Verified, Documents Verified aur Physical Visit ke indicators sirf unhi checks ko zahir karte hain jo PlotMark ne mukammal kiye hon. Yeh kisi property ki qanooni haisiyat, ownership, title, condition ya transaction ki mukammal guarantee nahi hain.':'رابطے کی تصدیق، دستاویزات کی تصدیق اور موقع پر معائنے کے نشانات صرف ان جانچ کے مراحل کو ظاہر کرتے ہیں جو پلاٹ مارک نے مکمل کیے ہوں۔ یہ کسی پراپرٹی کی قانونی حیثیت، ملکیت، حقِ ملکیت، حالت یا لین دین کی مکمل ضمانت نہیں ہیں۔',
    'Buyers, Sellers, Tenants Aur Landlords Ki Zimmedari':'خریداروں، فروخت کنندگان، کرایہ داروں اور مالک مکان کی ذمہ داری',
    'Har user ko doosri party ki identity, authority, property documents, ownership, condition, availability aur tamam zaroori details apni tasalli ke mutabiq verify karni chahiye. Kisi bhi agreement ya payment se pehle munasib ehtiyat karein.':'ہر صارف کو دوسری فریق کی شناخت، اختیار، پراپرٹی کی دستاویزات، ملکیت، حالت، دستیابی اور تمام ضروری تفصیلات خود اطمینان کے مطابق جانچنی چاہییں۔ کسی بھی معاہدے یا ادائیگی سے پہلے مناسب احتیاط کریں۔',
    'Listing Ki Taza Maloomat':'فہرست کی تازہ معلومات',
    'Property owner ya submitter ko property ke sold, leased, unavailable ya kisi bhi relevant status change ki ittila PlotMark ko deni chahiye. Purani ya ghalat maloomat report ki ja sakti hai.':'پراپرٹی کے مالک یا درخواست جمع کروانے والے کو پراپرٹی کے فروخت ہونے، کرائے پر دیے جانے، دستیاب نہ رہنے یا کسی بھی متعلقہ حیثیت میں تبدیلی کی اطلاع پلاٹ مارک کو دینی چاہیے۔ پرانی یا غلط معلومات کی رپورٹ کی جا سکتی ہے۔',
    'Ghair-Munasib Istemaal':'غیر مناسب استعمال',
    'Fraud, spam, fake listings, kisi doosre ki zaati maloomat ka ghair-mujaz istemaal, ya platform ko nuqsan pohanchane wali activity ki ijazat nahi.':'دھوکا دہی، غیر مطلوب پیغامات، جعلی فہرستیں، کسی دوسرے کی ذاتی معلومات کا غیر مجاز استعمال یا پلیٹ فارم کو نقصان پہنچانے والی سرگرمی کی اجازت نہیں ہے۔',
    'Deals Aur Transactions':'معاملات اور لین دین',
    'Property ke mutalliq final inspection, negotiation, agreement, payment aur transaction ka faisla mutaliqa parties ki zimmedari hai. Kisi bhi deal ko final karne se pehle tamam zaroori tasdeeq aur qanooni mashwara hasil karein.':'پراپرٹی کے حتمی معائنے، گفت و شنید، معاہدے، ادائیگی اور لین دین کا فیصلہ متعلقہ فریقین کی ذمہ داری ہے۔ کسی بھی معاملے کو حتمی شکل دینے سے پہلے تمام ضروری تصدیق اور قانونی مشورہ حاصل کریں۔',
    'Sharaait Mein Tabdeeli':'شرائط میں تبدیلی',
    'PlotMark waqtan-fawaqtan in sharaait ko update kar sakta hai. Updated sharaait isi page par publish ki jayengi.':'پلاٹ مارک وقتاً فوقتاً ان شرائط کو اپ ڈیٹ کر سکتا ہے۔ تازہ ترین شرائط اسی صفحے پر شائع کی جائیں گی۔',
    'Contact Details':'رابطے کی تفصیلات',
    'WhatsApp Par Rabta Karein':'واٹس ایپ پر رابطہ کریں',
    'Contact details filhal dastiyab nahi hain.':'رابطے کی تفصیلات فی الحال دستیاب نہیں ہیں۔',
    'Home':'ہوم',
    'main nawabshah van stop ہالا چوک':'مین نوابشاہ وین اسٹاپ، ہالا چوک',
    'Main Nawabshah Van Stop ہالا چوک':'مین نوابشاہ وین اسٹاپ، ہالا چوک'
  });
  Object.assign(translations,{
    'Main location pr ghr he':'مرکزی مقام پر گھر ہے۔',
    'main location pr ghr he':'مرکزی مقام پر گھر ہے۔',
    'Main Location pr ghr he':'مرکزی مقام پر گھر ہے۔',
    'main Location pr ghr he':'مرکزی مقام پر گھر ہے۔',
    'Main location par ghar hai':'مرکزی مقام پر گھر ہے۔',
    'main location par ghar hai':'مرکزی مقام پر گھر ہے۔'
  });
  const translateText=value=>{
    let result=value;
    const dictionary=language==='en'?englishTranslations:translations;
    for(const [source,target] of Object.entries(dictionary).sort((a,b)=>b[0].length-a[0].length))result=result.split(source).join(target);
    return result;
  };
  function translateTree(root){
    const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);
    const nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);
    for(const node of nodes){const next=translateText(node.nodeValue);if(next!==node.nodeValue)node.nodeValue=next;}
    root.querySelectorAll?.('input,textarea,select,button,a,[aria-label],[title]').forEach(el=>{
      for(const attr of ['placeholder','aria-label','title','alt'])if(el.hasAttribute(attr)){const v=el.getAttribute(attr),t=translateText(v);if(t!==v)el.setAttribute(attr,t);}
    });
  }
  function applyLanguage(){
    document.documentElement.lang=language==='ur'?'ur':'en';
    document.documentElement.dir=language==='ur'?'rtl':'ltr';
    document.body.classList.toggle('language-urdu',language==='ur');
    document.body.classList.remove('language-roman');
    document.title='PlotMark | Shahdadpur Property Marketplace';
    document.querySelector('meta[name="application-name"]')?.setAttribute('content','PlotMark');
    document.querySelector('meta[name="apple-mobile-web-app-title"]')?.setAttribute('content','PlotMark');
    document.querySelector('meta[property="og:title"]')?.setAttribute('content','PlotMark | Shahdadpur Property Marketplace');
    const manifest=document.querySelector('link[rel="manifest"]');if(manifest){const m={id:'/',name:'PlotMark Properties — Shahdadpur',short_name:'PlotMark',description:language==='ur'?'شہدادپور میں پراپرٹی کی خرید و فروخت اور کرائے کا پلیٹ فارم۔':'Shahdadpur property sale and rent marketplace.',start_url:'/',scope:'/',display:'standalone',background_color:'#ffffff',theme_color:'#123f35',icons:[{src:'/icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},{src:'/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'/plotmark-symbol.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}]};manifest.href='data:application/manifest+json;charset=utf-8,'+encodeURIComponent(JSON.stringify(m));}
    const description=document.querySelector('meta[name="description"]');if(description)description.content=language==='ur'?'شہدادپور میں فروخت اور کرائے کے لیے پراپرٹی تلاش کریں یا اپنی پراپرٹی جمع کروائیں۔':'Browse property for sale and rent in Shahdadpur. Explore properties or submit a listing for review on PlotMark.';
    translateTree(app);
    const modalContent=document.getElementById('modal-content');if(modalContent)translateTree(modalContent);
    const toggle=document.getElementById('language-toggle');if(toggle)toggle.textContent=language==='ur'?'English':'اردو';
  }
  const languageObserver=new MutationObserver(records=>{for(const record of records){if(record.type==='childList')record.addedNodes.forEach(node=>{if(node.nodeType===Node.TEXT_NODE){const t=translateText(node.nodeValue);if(t!==node.nodeValue)node.nodeValue=t;}else if(node.nodeType===Node.ELEMENT_NODE)translateTree(node);});}});
  languageObserver.observe(app,{childList:true,subtree:true});
  function header(admin=false){
    const home=window.PLOTMARK_ADMIN_PAGE?publicUrl:'/';
    if(admin)return `<header class="header admin-header">
      <div class="admin-utilitybar"><button type="button" id="admin-top-menu" aria-label="Open menu">☰</button><div class="admin-utility-actions"><button type="button" id="admin-notifications" aria-label="Review notifications">♧</button><button type="button" id="admin-profile" aria-label="Admin profile">♙</button></div></div>
      <nav class="nav admin-brandbar"><a class="admin-back" href="${home}" aria-label="Back to website">←</a><a class="brand" href="/dashboard">${logo}<span><strong>PlotMark</strong><small>Shahdadpur property marketplace</small></span></a><button id="signout">⇥ &nbsp; Sign out</button></nav>
    </header>`;
    return `<header class="header"><nav class="nav"><a class="brand" href="${home}">${logo}<span><strong>PlotMark</strong><small>Shahdadpur property marketplace</small></span></a>
      <div class="navlinks"><button type="button" class="primary nav-cta" data-nav="sell">Sell</button><button type="button" class="primary nav-cta" data-nav="rent">Rent</button></div>
      <div class="public-actions"><button type="button" class="language-toggle" id="language-toggle" aria-label="Change language">${language==='ur'?'English':'اردو'}</button><button class="primary" id="post">Post Property</button></div></nav></header>`;
  }
  function footer(){return `<footer class="footer"><div class="container footer-inner"><div class="footer-top"><span>© PlotMark · Shahdadpur</span></div><div class="footer-links"><button type="button" id="share-app" class="share-footer">↗ Share PlotMark App</button><a href="#about">About</a><a href="#contact">Contact</a><a href="#privacy">Privacy</a><a href="#terms">Terms</a></div></div></footer>`;}
  function adminLoginHeader(){return `<header class="header admin-header"><nav class="nav admin-brandbar"><span class="brand">${logo}<span><strong>PlotMark</strong><small>Admin workspace</small></span></span></nav></header>`;}
  async function shareApp(){
    try{
      if(navigator.share){await navigator.share({url:publicUrl});return;}
      if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(publicUrl);toast('App URL copied.');return;}
      const input=document.createElement('textarea');
      input.value=publicUrl;input.setAttribute('readonly','');input.style.position='fixed';input.style.opacity='0';
      document.body.append(input);input.select();
      const copied=document.execCommand('copy');input.remove();
      if(copied)toast('App URL copied.');
      else prompt('',publicUrl);
    }catch(e){if(e?.name!=='AbortError')toast('Unable to share app URL.');}
  }
  function bindHeader(){if($('admin-top-menu'))$('admin-top-menu').onclick=()=>{$('admin-more-panel').hidden=!$('admin-more-panel').hidden;};if($('admin-notifications'))$('admin-notifications').onclick=()=>{adminSection='Submissions';adminPage();};if($('admin-profile'))$('admin-profile').onclick=()=>{const panel=$('admin-more-panel');if(panel)panel.hidden=!panel.hidden;};if($('language-toggle'))$('language-toggle').onclick=()=>{language=language==='en'?'ur':'en';localStorage.setItem(languageKey,language);location.reload();};if($('post'))$('post').onclick=()=>postForm(types[0]);if($('share-app'))$('share-app').onclick=shareApp;document.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{const action=b.dataset.nav;if(action==='sell')postForm(types[0]);else if(action==='rent')postForm(types[1]);else if(action==='buy')showBuyContact();});if($('signout'))$('signout').onclick=async()=>{await db.auth.signOut();adminUser=null;route();};}
  function showBuyContact(){
    const phone=String(settings.contact_phone||'').trim(),email=String(settings.contact_email||'').trim(),wa=String(settings.whatsapp_number||'').replace(/\D/g,'');
    const message=encodeURIComponent(language==='ur'?'السلام علیکم، مجھے شہدادپور میں پراپرٹی خریدنے میں دلچسپی ہے۔ براہِ کرم میری رہنمائی فرمائیں۔':'Assalam-o-Alaikum, I am interested in buying a property in Shahdadpur. Please guide me.');
    const contact=wa?'<a class="primary" style="display:inline-block;text-decoration:none;padding:12px 16px;border-radius:10px" href="https://wa.me/'+esc(wa)+'?text='+message+'" target="_blank" rel="noopener">Contact on WhatsApp</a>':'<p class="notice">WhatsApp contact is not available yet. Please use the contact details below.</p>';
    openModal('Buy a property',`<p class="subtle">Looking to buy in Shahdadpur? Contact PlotMark and our team will help you find suitable properties.</p><div style="display:grid;gap:12px;margin-top:16px">${contact}${phone?'<p><strong>Phone:</strong> '+esc(phone)+'</p>':''}${email?'<p><strong>Email:</strong> <a href="mailto:'+esc(email)+'">'+esc(email)+'</a></p>':''}${!phone&&!email&&!wa?'<p class="notice">PlotMark contact details are being configured. Please check back shortly.</p>':''}</div>`);
  }
  function openModal(title,html){
    content.innerHTML=`<div class="modalhead"><h2>${esc(title)}</h2><button id="close-modal" aria-label="Close">✕</button></div>${html}`;
    $('close-modal').onclick=()=>modal.close();if(!modal.open)modal.showModal();if(typeof applyLanguage==='function')applyLanguage();
  }
  async function loadSettings(){
    const {data,error:settingsError}=await db.from('website_settings').select('setting_key,setting_value');
    if(settingsError||!data){
      if(!window.PLOTMARK_ADMIN_PAGE){
        try{
          const cached=JSON.parse(localStorage.getItem(publicSettingsCacheKey)||'null');
          if(cached&&typeof cached==='object'){settings=cached;if(Array.isArray(settings.city_areas))cityAreas=settings.city_areas;return;}
        }catch{}
      }
      if(settingsError)throw settingsError;
      return;
    }
    settings=Object.fromEntries(data.map(r=>[r.setting_key,r.setting_value]));
    if(Array.isArray(settings.city_areas))cityAreas=settings.city_areas;
    if(!window.PLOTMARK_ADMIN_PAGE){
      try{localStorage.setItem(publicSettingsCacheKey,JSON.stringify(settings));}
      catch(cacheError){console.warn('Public settings cache was not updated:',cacheError);}
    }
  }
  function policy(){return {...defaultPolicy,seller_enabled:true,buyer_enabled:false,landlord_enabled:false,tenant_enabled:false,...(settings.commission_policy||{})};}
  async function loadSponsored(){
    const now=new Date().toISOString();
    const {data}=await db.from('advertisements').select('title,media_type,media_url,starts_at,ends_at')
      .eq('status','active').eq('payment_status','paid').lte('starts_at',now).gte('ends_at',now).order('created_at',{ascending:false}).limit(1);
    sponsored=data?.[0]||null;
  }
  function adBlock(){
    if(!sponsored?.media_url)return '';
    const a=sponsored;
    return `<section class="sponsored" aria-label="Sponsored advertisement">
      <div class="sponsor-head"><span class="eyebrow">Sponsored</span><strong>${esc(a.title||'Featured advertisement')}</strong></div>
      ${a.media_type==='image'?`<img src="${esc(a.media_url)}" alt="${esc(a.title||'Sponsored advertisement')}">`:
        `<video controls playsinline preload="metadata" src="${esc(a.media_url)}"></video>`}</section>`;
  }
  async function refreshHomepageAd(){
    const {data,error:e}=await db.from('advertisements').select('title,media_type,media_url,starts_at,ends_at')
      .eq('status','active').eq('payment_status','paid').order('created_at',{ascending:false}).limit(1);
    if(e)throw e;
    const result=await db.from('website_settings').upsert({setting_key:'homepage_ad',setting_value:data?.[0]||{}},{onConflict:'setting_key'});
    if(result.error)throw result.error;
  }
  async function loadListings(){
    const {data,error:e}=await db.from('properties').select('id,public_id,title,city,type,purpose,price,area,status,category,neighborhood,description,price_mode,price_label,area_unit,bedrooms,bathrooms,payment_terms,published_at,created_at').eq('approval_status','approved').eq('is_active',true).in('submission_type',['Sale','Rent']).order('created_at',{ascending:false});
    if(e)throw e;listings=data||[];
    // Preview-only sample listing; never read from or write to the production database.
    if(location.hostname!=='plotmark-shahdadpur.pages.dev'&&location.hostname.endsWith('.plotmark-shahdadpur.pages.dev')){
      listings.unshift({id:'00000000-0000-4000-8000-000000000024',public_id:'PM-DEMO-24M',title:'Demo Plot — Installment Plan',city:'Shahdadpur',type:'Plot',purpose:'Sale',submission_type:'Sale',category:'Plot',neighborhood:'Demo Listing',description:'This is a sample listing for preview purposes only. Cash price: PKR 10,000,000. Total installment price: PKR 15,000,000 over 24 months.',price:'10000000',area:null,status:'Available',price_mode:'Exact',area_unit:'sq ft',payment_terms:{method:'Installments',cash_price:10000000,total_installment_price:15000000,booking_amount:3000000,monthly_installment:100000,installment_months:24,quarterly_installment:600000,semi_annual_installment:1200000,notes:'DEMO LISTING — not a real property. Cash price PKR 10,000,000. Installment total PKR 15,000,000: booking PKR 3,000,000, 24 monthly payments of PKR 100,000, 8 quarterly payments of PKR 600,000, and 4 semi-annual payments of PKR 1,200,000.'},created_at:new Date().toISOString(),published_at:new Date().toISOString(),images:[],utilities:[],verifications:[],is_demo:true});
    }
    if(listings.length){
      const ids=listings.map(p=>p.id);
      const [imageResult,featureResult,verificationResult]=await Promise.all([
        db.from('property_images').select('property_id,image_url,is_cover,sort_order').in('property_id',ids).order('sort_order'),
        db.from('property_features').select('property_id,feature_name,feature_value').in('property_id',ids),
        db.from('public_property_verifications').select('property_id,verification_type').in('property_id',ids)
      ]);
      if(imageResult.error)throw imageResult.error;
      if(featureResult.error)throw featureResult.error;
      if(verificationResult.error)throw verificationResult.error;
      for(const p of listings){
        const imgs=(imageResult.data||[]).filter(i=>i.property_id===p.id&&i.image_url);
        p.images=imgs.sort((a,b)=>Number(b.is_cover)-Number(a.is_cover)).map(i=>i.image_url);
        p.utilities=(featureResult.data||[]).filter(f=>f.property_id===p.id&&['Electricity','Gas','Water'].includes(f.feature_name)&&!['no','false','unavailable','not available'].includes(String(f.feature_value||'').trim().toLowerCase())).map(f=>f.feature_name);
        p.verifications=(verificationResult.data||[]).filter(v=>v.property_id===p.id).map(v=>v.verification_type);
      }
    }
    offlineCatalogue=false;catalogueCachedAt=null;
    try{
      const snapshot={savedAt:new Date().toISOString(),listings:listings.slice(0,200)};
      const serialized=JSON.stringify(snapshot);
      if(serialized.length<=1500*1024)localStorage.setItem(publicCatalogueCacheKey,serialized);
    }catch(cacheError){console.warn('Public catalogue cache was not updated:',cacheError);}
  }
  function restorePublicCatalogue(){
    try{
      const snapshot=JSON.parse(localStorage.getItem(publicCatalogueCacheKey)||'null');
      if(!snapshot||!Array.isArray(snapshot.listings))return false;
      listings=snapshot.listings;offlineCatalogue=true;catalogueCachedAt=snapshot.savedAt||null;return true;
    }catch{return false;}
  }
  function offlineCatalogueNotice(){
    const when=catalogueCachedAt?new Date(catalogueCachedAt).toLocaleString():'an earlier visit';
    return '<div class="notice" role="status">You are offline. Showing up to 200 of the most recently saved public listings from '+esc(when)+'. Prices and availability may have changed; contact PlotMark to confirm.</div>';
  }
  function isResidential(p){return ['House','Flat','Residential'].includes(String(p?.category||p?.type||'').trim());}
  function canShowBathrooms(p){return String(p?.category||p?.type||'').trim()!=='Plot';}
  function utilityBadges(p){
    const labels={Electricity:'⚡ Electricity',Gas:'🔥 Gas',Water:'💧 Water'};
    return (p.utilities||[]).filter((v,i,a)=>a.indexOf(v)===i&&labels[v]).map(v=>'<span>'+labels[v]+'</span>').join('');
  }
  async function compressPropertyPhoto(file){
    const maxBytes=800*1024,maxDimension=1920;
    let image=null,cleanup=()=>{};
    if(typeof createImageBitmap==='function'){
      try{image=await createImageBitmap(file);cleanup=()=>image.close?.();}catch{}
    }
    if(!image){
      const objectUrl=URL.createObjectURL(file);
      try{
        image=await new Promise((resolve,reject)=>{
          const img=new Image();
          img.onload=()=>resolve(img);
          img.onerror=()=>reject(Error('This photo could not be opened. Please choose another image.'));
          img.src=objectUrl;
        });
        cleanup=()=>URL.revokeObjectURL(objectUrl);
      }catch(err){URL.revokeObjectURL(objectUrl);throw err;}
    }
    try{
      let width=Math.max(1,Math.round(image.width*Math.min(1,maxDimension/Math.max(image.width,image.height))));
      let height=Math.max(1,Math.round(image.height*Math.min(1,maxDimension/Math.max(image.width,image.height))));
      let mime='image/webp';
      const encode=(canvas,type,quality)=>new Promise(resolve=>canvas.toBlob(resolve,type,quality));
      for(let attempt=0;attempt<6;attempt++){
        const canvas=document.createElement('canvas');
        canvas.width=width;canvas.height=height;
        const ctx=canvas.getContext('2d',{alpha:false});
        if(!ctx)throw Error('Photo compression is not supported by this browser.');
        ctx.fillStyle='#fff';ctx.fillRect(0,0,width,height);ctx.drawImage(image,0,0,width,height);
        let blob=await encode(canvas,'image/webp',0.86);
        if(!blob||blob.type!=='image/webp'){mime='image/jpeg';}
        for(const quality of [0.86,0.78,0.70,0.62]){
          blob=await encode(canvas,mime,quality);
          if(!blob)throw Error('Photo compression failed. Please try another image.');
          if(blob.size<=maxBytes){
            const ext=mime==='image/webp'?'webp':'jpg';
            return new File([blob],file.name.replace(/\.[^.]+$/,'')+'.'+ext,{type:mime,lastModified:Date.now()});
          }
        }
        width=Math.max(1,Math.round(width*0.82));
        height=Math.max(1,Math.round(height*0.82));
        if(width===640&&height===640&&attempt>=4)break;
      }
      throw Error('Photo could not be compressed below 800 KB. Please choose a smaller photo.');
    }finally{cleanup();}
  }
  function price(p){const currency=language==='ur'?'روپے ':'Rs. ';return p.price_mode==='Contact for Price'?'Contact for Price':`${currency}${money(p.price)}${p.price_mode==='Negotiable'?(language==='ur'?' · قیمت پر بات چیت ممکن':' · Negotiable'):''}`;}
  function pricePerSqFt(p){
    const unit=String(p.area_unit||'').trim().toLowerCase().replace(/\s+/g,' ');
    const size=Number(p.area),amount=Number(p.price);
    if(dbType(p.submission_type||p.purpose)!=='Sale'||unit!=='sq ft'||p.price_mode==='Contact for Price'||!Number.isFinite(size)||size<=0||!Number.isFinite(amount)||amount<=0)return '';
    return `${language==='ur'?'روپے ':'Rs. '}${new Intl.NumberFormat('en-PK',{maximumFractionDigits:2}).format(amount/size)} ${language==='ur'?'فی مربع فٹ':'/ sq ft'}`;
  }
  function renderHome(){
    const tabs=['All properties','For sale','For rent'];
    app.innerHTML=header()+`<section class="hero"><div class="container hero-content">
      <h1>Shahdadpur ki property,<br>ab ek hi jagah!</h1>
      <p>Apni property sale ya rent par dein, ya apne liye ghar, plot aur commercial property khareedein ya kiraye par lein. PlotMark ke saath property ka safar banayein asaan aur bharosaymand.</p>
      <div class="trust"><span>✓ Har listing admin ki jaanch ke baad publish hoti hai</span><span>♙ Aapki zaati maloomat mehfooz rakhi jati hain</span></div>
    </div></section>
    <div class="container public-home-content">${offlineCatalogue?offlineCatalogueNotice():''}
      <section class="searchbox">
        <div class="searchtop"><div><div class="eyebrow">Property search</div><h2>Explore the market</h2></div>
          <div class="tabs">${tabs.map(t=>`<button type="button" data-tab="${t}" class="${filter.type===t?'active':''}">${t}</button>`).join('')}</div>
        </div>
        <form id="search" class="searchfields">
          ${select('Area in Shahdadpur','area',['All areas',...Array.from(new Set([...cityAreas,...listings.map(p=>p.neighborhood).filter(Boolean)]))],filter.area||'All areas')}
          ${select('Property type','category',['All types',...categoriesFor()],filter.category||'All types')}
          ${field('Property ID','id','text',filter.id,'placeholder="e.g. PM-000001"')}
          <button class="primary search-submit">⌕ &nbsp; Search</button>
        </form>
      </section>
      ${adBlock()}
      <section class="collection"><div class="sectionhead"><div><div class="eyebrow">Property collection</div><h2 class="section-title">Explore properties</h2><p class="subtle" id="result-count"></p></div>
        ${select('Sort by','sort',['Recent','Price low to high','Price high to low'],filter.sort)}
      </div><div id="results"></div></section>
    </div>`+footer();
    bindHeader();applyLanguage();
    document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{filter.type=b.dataset.tab;filter.category='';listingPage=1;renderHome();});
    $('search').onsubmit=e=>{
      e.preventDefault();const f=new FormData(e.target);
      filter.area=f.get('area')==='All areas'?'':f.get('area');filter.category=f.get('category')==='All types'?'':f.get('category');filter.id=f.get('id').trim();listingPage=1;renderCards();
    };
    document.querySelector('[name=sort]').onchange=e=>{filter.sort=e.target.value;listingPage=1;renderCards();};
    renderCards();
  }
  function categoriesFor(){return categories.filter(c=>!(filter.type==='For rent'&&c==='Plot'));}
  function renderCards(){
    const target=$('results');if(!target)return;
    let list=listings.filter(p=>{
      const t=p.submission_type||p.purpose||'';
      return (filter.type==='All properties'||dbType(({ 'For sale':types[0],'For rent':types[1]})[filter.type])===dbType(t))
        &&(!filter.area||p.neighborhood===filter.area)&&(!filter.category||p.category===filter.category)
        &&(!filter.id||String(p.public_id||'').toLowerCase().includes(filter.id.toLowerCase()))

    });
    if(filter.sort!=='Recent')list.sort((a,b)=>{
      const aContact=a.price_mode==='Contact for Price',bContact=b.price_mode==='Contact for Price';
      if(aContact!==bContact)return aContact?1:-1;
      if(aContact&&bContact)return 0;
      const delta=(Number(a.price)||0)-(Number(b.price)||0);
      return filter.sort==='Price low to high'?delta:-delta;
    });
    $('result-count').textContent=list.length+' properties found';
    if(!list.length){listingPage=1;target.innerHTML=`<div class="empty"><div class="emptyicon">⌂</div><h3>No properties found</h3><p class="subtle">Try another search or submit a property for review.</p><button id="empty-post">Post property</button></div>`;$('empty-post').onclick=()=>postForm(filter.type==='For rent'?types[1]:types[0]);return;}
    const totalPages=Math.max(1,Math.ceil(list.length/listingPageSize));
    listingPage=Math.min(listingPage,totalPages);
    const pageItems=list.slice((listingPage-1)*listingPageSize,listingPage*listingPageSize);
    target.innerHTML='<div class="cards">'+pageItems.map(p=>'<article class="property"><a class="property-photo" href="#property/'+encodeURIComponent(p.id)+'">'+(p.images?.[0]?'<img src="'+esc(p.images[0])+'" alt="'+esc(p.title)+'" loading="lazy" decoding="async">':'<div class="placeholder">⌂</div>')+'<span class="photo-purpose-badge">'+esc(photoPurposeLabel(p))+'</span></a><div class="cardbody"><h3>'+esc(p.title)+'</h3><p class="subtle card-location">⌖ '+esc([p.neighborhood,p.city].filter(Boolean).join(', '))+'</p><div class="property-features">'+(p.area?'<span>📐 '+esc(p.area)+' '+esc(p.area_unit||'')+'</span>':'')+(isResidential(p)&&Number(p.bedrooms)>0?'<span>🛏️ '+esc(p.bedrooms)+' Beds</span>':'')+(canShowBathrooms(p)&&Number(p.bathrooms)>0?'<span>🚿 '+esc(p.bathrooms)+' Baths</span>':'')+utilityBadges(p)+'</div><div class="card-price-row"><div class="price">'+esc(price(p))+'</div></div>'+(pricePerSqFt(p)?'<p class="per-sqft">'+esc(pricePerSqFt(p))+'</p>':'')+'<a class="card-details-link" href="#property/'+encodeURIComponent(p.id)+'">View property details <span>→</span></a></div></article>').join('')+'</div>'+(totalPages>1?'<div class="listing-pagination"><span>Showing '+((listingPage-1)*listingPageSize+1)+'–'+Math.min(listingPage*listingPageSize,list.length)+' of '+list.length+' properties · Page '+listingPage+' of '+totalPages+'</span><div><button type="button" class="secondary" data-list-page="prev" '+(listingPage===1?'disabled':'')+'>Previous</button><button type="button" class="secondary" data-list-page="next" '+(listingPage===totalPages?'disabled':'')+'>Next</button></div></div>':'');
    target.querySelectorAll('[data-list-page]').forEach(button=>button.onclick=()=>{listingPage=button.dataset.listPage==='prev'?Math.max(1,listingPage-1):Math.min(totalPages,listingPage+1);renderCards();});
    target.querySelectorAll('.property-photo img').forEach(img=>img.addEventListener('error',()=>{
      const placeholder=document.createElement('div');placeholder.className='placeholder';placeholder.textContent='⌂';img.replaceWith(placeholder);
    },{once:true}));
  }
  function verificationBadges(p){
    const labels={phone:'Contact Verified',documents:'Documents Verified',physical_visit:'Physical Visit'};
    return (p.verifications||[]).map(type=>'<span class="verification-badge">'+(type==='phone'?'☎':type==='documents'?'▤':'⌖')+' '+labels[type]+'</span>').join('');
  }
  function paymentTerms(p){const raw=p?.payment_terms;if(!raw)return null;try{return typeof raw==='string'?JSON.parse(raw):raw;}catch{return null;}}
  function paymentPlan(p){const plan=paymentTerms(p);return plan&&plan.method==='Installments'?plan:null;}
  function rentTerms(p){const plan=paymentTerms(p);return plan&&plan.method==='RentAdvance'?plan:null;}
  function formatPlanAmount(value){return value!==null&&value!==undefined&&value!==''?(language==='ur'?'روپے ':'PKR ')+money(value):'—';}
  function whatsapp(p){
    const num=String(settings.whatsapp_number||'').replace(/\D/g,'');
    if(!num){toast('WhatsApp number has not been configured yet.');return;}
    const msg=language==='ur'?'السلام علیکم!\n\nمجھے PlotMark پر درج ایک پراپرٹی میں دلچسپی ہے۔\n\nپراپرٹی شناختی نمبر: '+(p.public_id||p.id)+'\n\nبراہِ کرم اس پراپرٹی کی مزید تفصیلات، قیمت اور دستیابی کے بارے میں رہنمائی فرمائیں۔\n\nشکریہ!\nPlotMark':'Assalam-o-Alaikum!\n\nMain PlotMark par listed ek property mein dilchaspi rakhta/rakhti hoon.\n\nProperty ID: '+(p.public_id||p.id)+'\n\nBarah-e-karam is property ki mazeed tafseel, price aur availability ke baare mein maloomat dein.\n\nShukriya!\nPlotMark';
    window.open('https://wa.me/'+num+'?text='+encodeURIComponent(msg),'_blank','noopener');
  }
  function detail(id){
    const p=listings.find(p=>p.id===id);
    if(!p){app.innerHTML=header()+'<div class="container collection"><a href="#home">← Back to properties</a><div class="empty"><h3>Property unavailable</h3><p class="subtle">This listing may no longer be active.</p></div></div>'+footer();bindHeader();return;}
    const images=(p.images||[]).filter(Boolean);
    const facts=[['Property type',p.category||p.type||'—'],['Purpose',displayType(p.submission_type||p.purpose)],['Location',[p.neighborhood,p.city].filter(Boolean).join(', ')||'—']];
    const featureChips='<div class="property-features detail-feature-chips">'+(p.area?'<span>📐 '+esc(p.area)+' '+esc(p.area_unit||'')+'</span>':'')+(isResidential(p)&&Number(p.bedrooms)>0?'<span>🛏️ '+esc(p.bedrooms)+' Beds</span>':'')+(canShowBathrooms(p)&&Number(p.bathrooms)>0?'<span>🚿 '+esc(p.bathrooms)+' Baths</span>':'')+utilityBadges(p)+'</div>';
    const gallery=images.length?'<div class="detail-gallery" data-gallery><div class="gallery-viewport"><div class="gallery-track">'+images.map((u,i)=>'<div class="gallery-slide"><img src="'+esc(u)+'" alt="'+esc(p.title)+' — photo '+(i+1)+'" draggable="false"></div>').join('')+'</div></div>'+(images.length>1?'<button class="gallery-arrow gallery-prev" type="button" data-gallery-prev aria-label="Previous photo">‹</button><button class="gallery-arrow gallery-next" type="button" data-gallery-next aria-label="Next photo">›</button><div class="gallery-dots">'+images.map((u,i)=>'<button type="button" class="gallery-dot '+(i===0?'active':'')+'" data-gallery-dot="'+i+'" aria-label="Show photo '+(i+1)+'" aria-current="'+(i===0?'true':'false')+'"></button>').join('')+'</div>':'')+'<span class="gallery-count"><span data-gallery-current>1</span> / '+images.length+'</span></div>':'<div class="detail-gallery detail-no-photo"><div class="placeholder">⌂</div><span>No photos available</span></div>';
    app.innerHTML=header()+'<main class="container detail-page">'+(offlineCatalogue?offlineCatalogueNotice():'')+'<nav class="detail-breadcrumb"><a href="#home">← Back to properties</a><span>Property ID: <strong>'+esc(p.public_id||'—')+'</strong></span></nav>'+gallery+adBlock()+
      '<section class="detail-heading"><div class="detail-tags"><span class="pill">'+esc(displayType(p.submission_type||p.purpose))+'</span></div><div class="verification-badges detail-verification-badges">'+verificationBadges(p)+'</div><h1>'+esc(p.title)+'</h1><p class="detail-location">⌖ '+esc([p.neighborhood,p.city].filter(Boolean).join(', ')||'Shahdadpur')+'</p></section>'+
      '<div class="detail-layout"><div class="detail-main"><section class="detail-price-panel"><div><span class="eyebrow">'+(p.submission_type==='Rent'?'Monthly rent':paymentPlan(p)?'Cash Price':'Asking price')+'</span><div class="detail-price">'+esc(price(p))+'</div>'+(pricePerSqFt(p)?'<p class="per-sqft">'+esc(pricePerSqFt(p))+'</p>':'')+'</div></section>'+
      '<section class="detail-section"><div class="eyebrow">At a glance</div><h2>Property overview</h2>'+featureChips+'<div class="detail-facts">'+facts.map(([label,value])=>'<div class="detail-fact"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join('')+'</div></section>'+
      (rentTerms(p)?'<section class="detail-section payment-plan-section rent-payment-section"><div class="eyebrow">Rent Payment Details</div><h2>Advance rent</h2><div class="payment-plan-grid">'+[['Advance Amount',rentTerms(p).advance_amount],['Advance Months',rentTerms(p).advance_months],['Security Deposit (Optional)',rentTerms(p).security_deposit]].filter(([,v])=>v!==null&&v!==undefined&&v!=='').map(([label,value])=>'<div class="payment-plan-item"><span>'+esc(label)+'</span><strong>'+esc(label==='Advance Months'?String(value)+' '+(language==='ur'?'مہینے':'months'):formatPlanAmount(value))+'</strong></div>').join('')+'</div></section>':'')+(paymentPlan(p)?(()=>{const plan=paymentPlan(p),months=Number(plan.installment_months)||0,quarterCount=Math.floor(months/3),halfYearCount=Math.floor(months/6),cashPrice=plan.cash_price??p.price,totalPrice=plan.total_installment_price??((Number(plan.booking_amount)||0)+(Number(plan.monthly_installment)||0)*months+(Number(plan.quarterly_installment)||0)*quarterCount+(Number(plan.semi_annual_installment)||0)*halfYearCount+(Number(plan.possession_payment)||0));const rows=[['Cash Price',cashPrice,'amount'],['Booking / Down Payment',plan.booking_amount,'amount'],['Monthly',plan.monthly_installment,'count',months],['Quarterly',plan.quarterly_installment,'count',quarterCount],['Semi-Annual',plan.semi_annual_installment,'count',halfYearCount],['Possession Payment',plan.possession_payment,'amount'],['Total Installment Price',totalPrice,'total']].filter(([,v])=>v!==null&&v!==undefined&&v!==''&&Number(v)>0);return '<section class="detail-section payment-plan-section"><div class="eyebrow">Installments Payment Amount Plan</div><div class="payment-plan-grid">'+rows.map(([label,value,kind,count])=>'<div class="payment-plan-item'+(kind==='total'?' payment-plan-total':'')+'"><span>'+esc(label)+'</span><strong>'+esc(formatPlanAmount(value)+(kind==='count'&&count>0?' × '+count:''))+'</strong></div>').join('')+'</div>'+(plan.notes?'<p class="payment-plan-notes">'+esc(plan.notes)+'</p>':'')+'</section>';})():'')+'<section class="detail-section"><div class="eyebrow">About this property</div><h2>Property description</h2><p class="detail-description">'+esc(p.description||'Contact PlotMark for more information about this property.')+'</p></section>'+
      '<section class="detail-section detail-id-row"><div><span class="eyebrow">Reference</span><strong>'+esc(p.public_id||'—')+'</strong></div><button type="button" id="copy-property-id">Copy Property ID</button></section></div>'+
      '<aside class="detail-contact"><span class="eyebrow">Interested in this property?</span><h2>Get in touch</h2><p>Contact PlotMark for the latest price, availability and further details. Your enquiry will include this property’s ID.</p><button id="wa" class="primary detail-contact-btn">Contact on WhatsApp</button>'+
      (settings.contact_phone?'<a class="detail-contact-link" href="tel:'+esc(settings.contact_phone)+'">Call PlotMark · '+esc(settings.contact_phone)+'</a>':'')+
      (settings.contact_email?'<a class="detail-contact-link" href="mailto:'+esc(settings.contact_email)+'">Email PlotMark</a>':'')+
      '<p class="detail-privacy">Your personal contact details remain private.</p></aside></div></main>'+footer();
    bindHeader();applyLanguage();
    $('wa').onclick=()=>whatsapp(p);
    $('copy-property-id').onclick=async()=>{try{await navigator.clipboard.writeText(p.public_id||'');toast('Property ID copied');}catch{toast('Copy is not available in this browser.');}};
    if(images.length){
      const galleryEl=app.querySelector('[data-gallery]');
      const track=galleryEl.querySelector('.gallery-track');
      const current=galleryEl.querySelector('[data-gallery-current]');
      const dots=[...galleryEl.querySelectorAll('[data-gallery-dot]')];
      let activePhoto=0,startX=0,startY=0;
      const showPhoto=(index)=>{
        activePhoto=(index+images.length)%images.length;
        track.style.transform='translate3d(-'+(activePhoto*100)+'%,0,0)';
        current.textContent=String(activePhoto+1);
        dots.forEach((dot,i)=>{dot.classList.toggle('active',i===activePhoto);dot.setAttribute('aria-current',i===activePhoto?'true':'false');});
      };
      galleryEl.querySelector('[data-gallery-prev]')?.addEventListener('click',()=>showPhoto(activePhoto-1));
      galleryEl.querySelector('[data-gallery-next]')?.addEventListener('click',()=>showPhoto(activePhoto+1));
      dots.forEach(dot=>dot.addEventListener('click',()=>showPhoto(Number(dot.dataset.galleryDot))));
      const viewport=galleryEl.querySelector('.gallery-viewport');
      viewport.addEventListener('pointerdown',e=>{startX=e.clientX;startY=e.clientY;});
      viewport.addEventListener('pointerup',e=>{const dx=e.clientX-startX,dy=e.clientY-startY;if(Math.abs(dx)>42&&Math.abs(dx)>Math.abs(dy)*1.2)showPhoto(activePhoto+(dx<0?1:-1));});
      viewport.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showPhoto(activePhoto-1);if(e.key==='ArrowRight')showPhoto(activePhoto+1);});
      viewport.tabIndex=0;
    }
  }
  async function postForm(submissionType=types[0]){
    await loadSettings().catch(()=>{});
    const sellerPolicy=policy(),sellerCommissionRate=sellerPolicy.seller_enabled?Number(sellerPolicy.seller)||0:0,sellerCommissionRequired=!!sellerPolicy.seller_enabled&&sellerCommissionRate>0;
    openModal(submissionType===types[1]?'Submit Property for Rent':submissionType===types[0]?'Submit Property for Sale':'Post a property',`<p class="subtle">Aapki bheji gayi property ki tafseelat pehle PlotMark ki team jaanchay gi. Manzoori ke baad hi yeh property public listing mein shamil ki jayegi.</p>
      <form id="post-form"><div class="formgrid" style="margin-top:14px">
      ${select('Submission type','submission_type',types,submissionType)}
      ${select('Category','category',categories,'Plot')}
      ${field('Property title','title','text','','required minlength="5" maxlength="120"')}
      ${field('Area / neighborhood','neighborhood','text','','required maxlength="100" list="city-areas"')}
      <datalist id="city-areas">${opts(cityAreas)}</datalist>
      ${field('Private address','address','text','','maxlength="250"')}
      ${field('Size','area','number','','required min="0.01" step="any"')}
      ${select('Unit','area_unit',['sq ft','sq yd','marla','kanal','acre'],'sq ft','required')}
      ${select('Price display','price_mode',['Exact','Negotiable','Contact for Price'])}
      ${field('Asking price (PKR)','asking_price','number','','min="1" step="any"')}
      <div class="full" id="payment-method-wrap" hidden>${select('Payment method','payment_method',['Cash','Installments'],'Cash')}<p class="subtle">Select how the seller is offering this property.</p></div>
      <div class="full rent-payment-fields" id="rent-payment-fields" hidden><p class="subtle">Enter the advance amount and how many months of rent it covers.</p>
        ${field('Advance Amount','rent_advance_amount','number','','min="0" step="any"')}
        ${field('Advance Months','rent_advance_months','number','','min="1" max="36" step="1"')}
        ${field('Security Deposit (Optional)','rent_security_deposit','number','','min="0" step="any"')}
      </div>
      <div class="full payment-plan-fields" id="payment-plan-fields" hidden><p class="subtle">Add installment details so buyers can understand the payment schedule.</p>
        ${field('Booking / Down Payment','booking_amount','number','','min="0" step="any"')}
        ${field('Monthly Installment','monthly_installment','number','','min="1" step="any"')}
        ${field('Installment Duration (Months)','installment_months','number','','min="1" max="600" step="1"')}
        ${field('Quarterly Installment','quarterly_installment','number','','min="0" step="any"')}
        ${field('Semi-Annual Installment','semi_annual_installment','number','','min="0" step="any"')}
        ${field('Possession Payment','possession_payment','number','','min="0" step="any"')}
        ${area('Additional Payment Plan Details','payment_plan_notes')}
      </div>
      <div class="full" id="bedroom-field">
      ${field('Bedrooms','bedrooms','number','','min="0"')}
      </div>
      <div class="full" id="bathroom-field">
      ${field('Bathrooms','bathrooms','number','','min="0"')}
      </div>
      <div class="full"><span class="eyebrow">Utilities</span><div class="row">${['Electricity','Gas','Water'].map(v=>`<label><input type="checkbox" name="utilities" value="${v}"> ${v}</label>`).join('')}</div></div>
      <div class="full" id="seller-agreement-wrap" hidden><label class="row" style="align-items:flex-start;gap:10px"><input type="checkbox" name="seller_commission_agreed" value="yes" style="margin-top:4px"><span><strong>${language==='ur'?'فروخت کنندہ کی کمیشن سے متعلق رضامندی':'Seller Commission Agreement'}</strong><br>${language==='ur'?'میں اس بات سے اتفاق کرتا/کرتی ہوں کہ اگر میری پراپرٹی پلاٹ مارک کے ذریعے فروخت ہوتی ہے تو میں پلاٹ مارک کو پراپرٹی کی حتمی فروخت کی قیمت کا':'Main tasdeeq karta/karti hoon ke agar meri property PlotMark ke zariye sell hoti hai, to main PlotMark ko property ki final sale price ka'} <strong>${language==='ur'?sellerCommissionRate+'٪ بطور کمیشن':sellerCommissionRate+'% commission'}</strong> ${language==='ur'?'ادا کروں گا/گی۔':'ada karne par razamand hoon.'}</span></label></div>
      ${area('Description','description')}
      ${field('Owner / landlord contact name','owner_name','text','','required minlength="2" maxlength="120"')}
      ${field('Private phone','owner_phone','tel','','required minlength="7" maxlength="20" pattern="[0-9+() -]{7,20}"')}
      ${select('Submitter role','submitter_role',['owner','agent','landlord'],'owner','required')}
      <label class="field"><span>Photos (up to 3 · max 10 MB each · auto-compressed)</span><input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>
      </div><p id="post-error" hidden class="notice error"></p><div class="formactions"><button class="primary">Submit for review</button></div></form>`);
    const form=$('post-form');
    const refresh=()=>{const f=form.elements;const t=f.submission_type.value;f.category.innerHTML=opts(t===types[1]?categories.filter(c=>c!=='Plot'):categories,f.category.value);f.asking_price.required=f.price_mode.value!=='Contact for Price';const sale=t===types[0],rent=t===types[1],requireSellerAgreement=sale&&sellerCommissionRequired;$('seller-agreement-wrap').hidden=!requireSellerAgreement;f.seller_commission_agreed.required=requireSellerAgreement;if(!requireSellerAgreement)f.seller_commission_agreed.checked=false;const methodWrap=$('payment-method-wrap'),planFields=$('payment-plan-fields'),rentFieldsEl=$('rent-payment-fields');methodWrap.hidden=false;methodWrap.style.display=sale?'block':'none';if(!sale)f.payment_method.value='Cash';const installments=sale&&f.payment_method.value==='Installments';planFields.hidden=false;planFields.style.display=installments?'block':'none';f.monthly_installment.required=installments;f.installment_months.required=installments;if(!installments){['booking_amount','monthly_installment','installment_months','quarterly_installment','semi_annual_installment','possession_payment','payment_plan_notes'].forEach(k=>f[k].value='');}rentFieldsEl.hidden=false;rentFieldsEl.style.display=rent?'block':'none';f.rent_advance_amount.required=rent;f.rent_advance_months.required=rent;if(!rent)['rent_advance_amount','rent_advance_months','rent_security_deposit'].forEach(k=>f[k].value='');const priceLabel=form.querySelector('label[for="asking_price"]');if(priceLabel)priceLabel.childNodes[0].textContent=rent?'Monthly Rent (PKR)':installments?'Cash Price (PKR)':'Asking price (PKR)';const residential=['House','Flat','Residential'].includes(f.category.value),bathroomAllowed=f.category.value!=='Plot';$('bedroom-field').hidden=!residential;$('bathroom-field').hidden=!bathroomAllowed;if(!residential)f.bedrooms.value='';if(!bathroomAllowed)f.bathrooms.value='';};
    form.elements.submission_type.onchange=refresh;form.elements.price_mode.onchange=refresh;form.elements.category.onchange=refresh;form.elements.payment_method.onchange=refresh;refresh();
    form.onsubmit=async e=>{
      e.preventDefault();const btn=form.querySelector('button');btn.disabled=true;const f=new FormData(form);
      const files=[...form.elements.photos.files];const id=crypto.randomUUID();const paths=[];
      try{
        if(!form.reportValidity())throw Error('Please complete all required fields correctly.');
        const isSale=f.get('submission_type')===types[0];
        const category=String(f.get('category')||'').trim();
        const title=String(f.get('title')||'').trim();
        const neighborhood=String(f.get('neighborhood')||'').trim();
        const ownerName=String(f.get('owner_name')||'').trim();
        const description=String(f.get('description')||'');
        const areaValue=Number(f.get('area'));
        const priceMode=String(f.get('price_mode')||'');
        const askingPrice=f.get('asking_price')?Number(f.get('asking_price')):null;
        const bedrooms=f.get('bedrooms')?Number(f.get('bedrooms')):null;
        const bathrooms=f.get('bathrooms')?Number(f.get('bathrooms')):null;
        const ownerPhone=String(f.get('owner_phone')||'').trim();
        const phoneDigits=ownerPhone.replace(/\D/g,'');
        const submitterRole=String(f.get('submitter_role')||'').trim();
        const paymentMethod=isSale?String(f.get('payment_method')||'Cash'):'Cash';
        const bookingAmount=f.get('booking_amount')?Number(f.get('booking_amount')):null;
        const monthlyInstallment=f.get('monthly_installment')?Number(f.get('monthly_installment')):null;
        const installmentMonths=f.get('installment_months')?Number(f.get('installment_months')):null;
        const quarterlyInstallment=f.get('quarterly_installment')?Number(f.get('quarterly_installment')):null;
        const semiAnnualInstallment=f.get('semi_annual_installment')?Number(f.get('semi_annual_installment')):null;
        const possessionPayment=f.get('possession_payment')?Number(f.get('possession_payment')):null;
        const paymentPlanNotes=String(f.get('payment_plan_notes')||'').trim();
        const rentAdvanceAmount=f.get('rent_advance_amount')?Number(f.get('rent_advance_amount')):null;
        const rentAdvanceMonths=f.get('rent_advance_months')?Number(f.get('rent_advance_months')):null;
        const rentSecurityDeposit=f.get('rent_security_deposit')?Number(f.get('rent_security_deposit')):null;
        if(!['Sale','Rent'].includes(dbType(f.get('submission_type'))))throw Error('Please select Property for Sale or Property for Rent.');
        if(!['Cash','Installments'].includes(paymentMethod))throw Error('Please select a valid payment method.');
        if(!isSale&&paymentMethod!=='Cash')throw Error('Installments are available only for properties for sale.');
        if(!isSale){if(!(Number.isFinite(rentAdvanceAmount)&&rentAdvanceAmount>=0))throw Error('Enter a valid advance amount.');if(!(Number.isInteger(rentAdvanceMonths)&&rentAdvanceMonths>0&&rentAdvanceMonths<=36))throw Error('Enter how many months the advance covers.');if(rentSecurityDeposit!==null&&(!Number.isFinite(rentSecurityDeposit)||rentSecurityDeposit<0))throw Error('Enter a valid security deposit.');}
        if(paymentMethod==='Installments'){
          if(!(Number.isFinite(monthlyInstallment)&&monthlyInstallment>0))throw Error('Enter a valid monthly installment.');
          if(!(Number.isInteger(installmentMonths)&&installmentMonths>0&&installmentMonths<=600))throw Error('Enter a valid installment duration in months.');
          for(const amount of [bookingAmount,quarterlyInstallment,semiAnnualInstallment,possessionPayment])if(amount!==null&&(!Number.isFinite(amount)||amount<0))throw Error('Payment plan amounts must be zero or greater.');
          if(paymentPlanNotes.length>2000)throw Error('Payment plan details cannot exceed 2,000 characters.');
        }
        if(!categories.includes(category)||(category==='Plot'&&!isSale))throw Error('Selected property category is not supported for this listing type.');
        if(title.length<5||title.length>120)throw Error('Property title must be between 5 and 120 characters.');
        if(!neighborhood||neighborhood.length>100)throw Error('Please enter a valid area / neighborhood (maximum 100 characters).');
        if(!(Number.isFinite(areaValue)&&areaValue>0))throw Error('Property size must be greater than zero.');
        if(!['sq ft','sq yd','marla','kanal','acre'].includes(f.get('area_unit')))throw Error('Please select a valid area unit.');
        if(!['Exact','Negotiable','Contact for Price'].includes(priceMode))throw Error('Please select a valid price display option.');
        if(priceMode==='Contact for Price'?askingPrice!==null:!(Number.isFinite(askingPrice)&&askingPrice>0))throw Error('Enter a valid price, or select Contact for Price.');
        if(description.length>3000)throw Error('Description cannot exceed 3,000 characters.');
        if(ownerName.length<2||ownerName.length>120)throw Error('Owner / landlord name must be between 2 and 120 characters.');
        if(phoneDigits.length<7||phoneDigits.length>15)throw Error('Owner / landlord ka valid phone number enter karein.');
        if(!['owner','agent','landlord'].includes(submitterRole))throw Error('Please select a valid submitter role.');
        if(bedrooms!==null&&(!Number.isInteger(bedrooms)||bedrooms<0||!['House','Flat','Residential'].includes(category)))throw Error('Bedrooms are only allowed for House, Flat or Residential properties.');
        if(bathrooms!==null&&(!Number.isInteger(bathrooms)||bathrooms<0||category==='Plot'))throw Error('Bathrooms are not allowed for Plot properties.');
        const utilities=f.getAll('utilities');
        if(utilities.some(v=>!['Electricity','Gas','Water'].includes(v)))throw Error('Please select valid utility options.');
        if(isSale&&sellerCommissionRequired&&!f.get('seller_commission_agreed'))throw Error('Property Sale submit karne ke liye Seller Commission Agreement par razamandi dena zaroori hai.');
        if(files.length>3)throw Error('Please select at most 3 photos.');
        if(files.some(file=>!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10*1024*1024))throw Error('Choose JPEG, PNG or WebP photos up to 10 MB each.');
        for(const file of files){
          const compressed=await compressPropertyPhoto(file);
          const path='pending/'+id+'/'+crypto.randomUUID()+'.'+(compressed.type==='image/webp'?'webp':'jpg');
          const {error}=await db.storage.from(cfg.pendingBucket).upload(path,compressed,{contentType:compressed.type});
          if(error)throw error;
          paths.push(path);
        }
        const row={
          submission_id:id,submission_code:'SUB-'+id.slice(0,8).toUpperCase(),
          submission_type:dbType(f.get('submission_type')),
          seller_commission_agreed:isSale&&sellerCommissionRequired,
          seller_commission_rate:isSale&&sellerCommissionRequired?sellerCommissionRate:0,
          seller_commission_agreed_at:isSale&&sellerCommissionRequired?new Date().toISOString():null,
          category,title,city:'Shahdadpur',neighborhood,address:f.get('address'),
          area_value:areaValue,area_unit:f.get('area_unit'),asking_price:askingPrice,
          price_mode:priceMode,description,bedrooms,bathrooms,
          monthly_installment:paymentMethod==='Installments'?monthlyInstallment:null,
          semi_annual_installment:paymentMethod==='Installments'?semiAnnualInstallment:null,
          payment_terms:paymentMethod==='Installments'?JSON.stringify({method:'Installments',cash_price:askingPrice,total_installment_price:(Number(bookingAmount)||0)+(Number(monthlyInstallment)||0)*(Number(installmentMonths)||0)+(Number(quarterlyInstallment)||0)*Math.floor((Number(installmentMonths)||0)/3)+(Number(semiAnnualInstallment)||0)*Math.floor((Number(installmentMonths)||0)/6)+(Number(possessionPayment)||0),booking_amount:bookingAmount,monthly_installment:monthlyInstallment,installment_months:installmentMonths,quarterly_installment:quarterlyInstallment,semi_annual_installment:semiAnnualInstallment,possession_payment:possessionPayment,notes:paymentPlanNotes}):(!isSale?JSON.stringify({method:'RentAdvance',advance_amount:rentAdvanceAmount,advance_months:rentAdvanceMonths,security_deposit:rentSecurityDeposit}):null),
          owner_name:ownerName,
          owner_phone:phoneDigits,submitter_role:submitterRole,utilities,
          photo_paths:paths,status:'pending'
        };
        const {error}=await db.from('submissions').insert(row);
        if(error)throw error;
        modal.close();toast('Submission received · '+row.submission_code);
      }catch(e){
        if(paths.length){
          try{const cleanup=await db.storage.from(cfg.pendingBucket).remove(paths);if(cleanup.error)console.warn('Failed-upload cleanup:',cleanup.error);}
          catch(cleanupError){console.warn('Failed-upload cleanup:',cleanupError);}
        }
        const errorElement=$('post-error');
        if(errorElement){errorElement.hidden=false;errorElement.textContent=error(e);}
        else toast('Property submit nahi ho saki: '+error(e));
      }finally{btn.disabled=false;}
    };
  }
  const sections={
    'Submissions':['submissions','submission_id',['title','submission_type','category','neighborhood','address','area_value','area_unit','asking_price','price_mode','monthly_installment','semi_annual_installment','payment_terms','description','bedrooms','bathrooms','owner_name','owner_phone','submitter_role','status','admin_notes']],
    'Properties':['properties','id',['public_id','title','category','submission_type','city','neighborhood','address','price','price_mode','area','area_unit','payment_terms','description','bedrooms','bathrooms','status','approval_status','is_active']],
    'Owners & contacts':['owners_contacts','owner_id',['full_name','phone','email','cnic','contact_role','notes']],
    'Property images':['property_images','image_id',['property_id','submission_id','object_path','image_url','is_cover','sort_order']],
    'Property features':['property_features','feature_id',['property_id','feature_name','feature_value']],
    'Deals & transactions':['deals_transactions','deal_id',['property_id','submission_id','owner_id','buyer_id','tenant_id','deal_type','commission_payer_role','deal_amount','commission_due','commission_paid','deal_status','notes']],
    'Advertisements':['advertisements','ad_id',['advertiser_name','title','media_type','media_url','starts_at','ends_at','payment_status','status']],
    'Admin users':['admin_users','user_id',['email','role','is_active']],
    'Activity logs':['activity_logs','log_id',['action','entity_type','entity_id','created_at']],
    'Website settings':['website_settings','setting_key',['setting_value']]
  };
  const bools=['is_active','is_enabled','is_cover'];
  const nums=['price','area','sort_order','commission_value','deal_amount','commission_due','commission_paid'];
  const enums={status:['pending','approved','rejected'],approval_status:['draft','approved','rejected'],submission_type:['Sale','Rent'],category:categories,price_mode:['Exact','Negotiable','Contact for Price'],verification_type:['phone','documents','physical_visit'],payment_status:['pending','paid','unpaid'],media_type:['image','video'],transaction_type:['Sale','Rent'],commission_type:['percentage','fixed']};
  async function log(action,entity,id){
    if(adminUser)await db.from('activity_logs').insert({actor_user_id:adminUser.id,action,entity_type:entity,entity_id:String(id||'')});
  }
  function businessSettings(){
    const cp=policy(),main=$('admin-main');
    main.innerHTML=`<div class="eyebrow">Marketplace configuration</div><h2>Business settings</h2>
      <p class="subtle">Set each commission independently. Switch it off to charge nobody in that payer category.</p>
      <form id="business-form"><div class="formgrid" style="margin-top:15px">
      ${select('Seller commission','seller_enabled',['On','Off'],cp.seller_enabled?'On':'Off')}
      ${field('Seller rate (%)','seller','number',cp.seller,'required min="0" max="100" step="0.01"')}
      ${select('Buyer commission','buyer_enabled',['On','Off'],cp.buyer_enabled?'On':'Off')}
      ${field('Buyer rate (%)','buyer','number',cp.buyer,'required min="0" max="100" step="0.01"')}
      ${select('Landlord commission','landlord_enabled',['On','Off'],cp.landlord_enabled?'On':'Off')}
      ${field('Landlord rate (%)','landlord','number',cp.landlord,'required min="0" max="100" step="0.01"')}
      ${select('Tenant commission','tenant_enabled',['On','Off'],cp.tenant_enabled?'On':'Off')}
      ${field('Tenant rate (%)','tenant','number',cp.tenant,'required min="0" max="100" step="0.01"')}
      ${area('Shahdadpur areas — one per line','areas',cityAreas.join('\n'))}</div>
      <p id="business-error" class="notice error" hidden></p><div class="formactions"><button class="primary">Save settings</button></div></form>`;
    $('business-form').onsubmit=async e=>{
      e.preventDefault();const form=e.target,button=form.querySelector('button'),f=new FormData(form);button.disabled=true;
      try{
        const next=Object.fromEntries(['seller','buyer','landlord','tenant'].map(k=>[k,Number(f.get(k))]));
        const enabled=Object.fromEntries(['seller','buyer','landlord','tenant'].map(k=>[k+'_enabled',f.get(k+'_enabled')==='On']));
        const lines=k=>[...new Set(String(f.get(k)).split(/\r?\n/).map(v=>v.trim()).filter(Boolean))];
        const areas=lines('areas');if(!areas.length)throw Error('Add at least one area.');
        for(const [transaction,payer,key] of [['Sale','Seller','seller'],['Sale','Buyer','buyer'],['Rent','Landlord','landlord'],['Rent','Tenant','tenant']]){
          const result=await db.from('commission_settings').update({commission_type:'percentage',commission_value:next[key],is_enabled:enabled[key+'_enabled']})
            .eq('transaction_type',transaction).eq('payer_role',payer).select('commission_id').single();
          if(result.error)throw result.error;
        }
        const result=await db.from('website_settings').upsert(
          {setting_key:'city_areas',setting_value:areas},{onConflict:'setting_key'}).select('setting_key');
        if(result.error||result.data?.length!==1)throw result.error||Error('Areas could not be saved.');
        const publicPolicy={...next,...enabled};
        const publicPolicySave=await db.from('website_settings').upsert({setting_key:'commission_policy',setting_value:publicPolicy},{onConflict:'setting_key'});if(publicPolicySave.error)throw publicPolicySave.error;
        settings.commission_policy=publicPolicy;settings.city_areas=cityAreas=areas;
        await log('update','business_settings','commission_policy');toast('Business settings saved');
      }catch(err){$('business-error').hidden=false;$('business-error').textContent=error(err);}
      finally{button.disabled=false;}
    };
  }

  function websiteContactSettings(){
    const main=$('admin-main');
    main.innerHTML=`<div class="eyebrow">Public website controls</div><h2>Website & Contact</h2>
      <p class="subtle">Changes are applied to the public website after saving.</p>
      <form id="contact-settings-form"><div class="formgrid">
        ${field('WhatsApp number (international format, digits only)','whatsapp_number','tel',settings.whatsapp_number||'','placeholder="923001234567"')}
        ${field('Business contact phone','contact_phone','tel',settings.contact_phone||'','placeholder="+92 300 1234567"')}
        ${field('Business email','contact_email','email',settings.contact_email||'','placeholder="info@example.com"')}
        ${select('Show app install popup','install_prompt_enabled',['On','Off'],settings.install_prompt_enabled===false?'Off':'On')}
      </div><p class="subtle">WhatsApp number should include country code 92 and no + sign or spaces. Install prompt availability depends on browser support; iPhone users will see manual Add to Home Screen instructions.</p>
      <p id="contact-settings-error" class="notice error" hidden></p><div class="formactions"><button class="primary">Save website settings</button></div></form>`;
    $('contact-settings-form').onsubmit=async e=>{
      e.preventDefault();const f=new FormData(e.target),button=e.target.querySelector('button');button.disabled=true;
      try{
        const wa=String(f.get('whatsapp_number')||'').replace(/\\D/g,'');
        const phone=String(f.get('contact_phone')||'').trim();
        const email=String(f.get('contact_email')||'').trim();
        if(wa&&!/^92[0-9]{10}$/.test(wa))throw Error('WhatsApp number must be Pakistan format 92 followed by 10 digits.');
        if(email&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid business email.');
        const install=f.get('install_prompt_enabled')==='On';
        const rows=[
          {setting_key:'whatsapp_number',setting_value:wa},
          {setting_key:'contact_phone',setting_value:phone},
          {setting_key:'contact_email',setting_value:email},
          {setting_key:'install_prompt_enabled',setting_value:install}
        ];
        const result=await db.from('website_settings').upsert(rows,{onConflict:'setting_key'}).select('setting_key');
        if(result.error||result.data?.length!==4)throw result.error||Error('Website settings could not be saved.');
        settings.whatsapp_number=wa;settings.contact_phone=phone;settings.contact_email=email;settings.install_prompt_enabled=install;
        await log('update','website_settings','contact_and_install');toast('Website contact settings saved.');
      }catch(err){$('contact-settings-error').hidden=false;$('contact-settings-error').textContent=error(err);}
      finally{button.disabled=false;}
    };
  }

  async function adminRoute(){
    if(recoveryMode)return;
    await loadSettings().catch(()=>{});
    const {data:{session}}=await db.auth.getSession();
    if(!session){adminUser=null;login();return;}
    const {data,error:e}=await db.from('admin_users').select('user_id,email,role,is_active').eq('user_id',session.user.id).maybeSingle();
    if(e||!data?.is_active||data.role!=='admin'){await db.auth.signOut();adminUser=null;login('This account has no active admin workspace access.');return;}
    adminUser=session.user;
    const {data:commissionRows,error:commissionError}=await db.from('commission_settings').select('transaction_type,payer_role,commission_value,is_enabled');
    if(commissionError){login('Unable to load commission controls.');return;}
    const commissionPolicy={...defaultPolicy,seller_enabled:false,buyer_enabled:false,landlord_enabled:false,tenant_enabled:false};
    for(const row of commissionRows||[]){const key=({Seller:'seller',Buyer:'buyer',Landlord:'landlord',Tenant:'tenant'})[row.payer_role];if(key){commissionPolicy[key]=Number(row.commission_value)||0;commissionPolicy[key+'_enabled']=!!row.is_enabled;}}
    settings.commission_policy=commissionPolicy;
    await adminPage();
  }
  function passwordRecovery(){
    app.innerHTML=adminLoginHeader()+`<main class="login"><div class="eyebrow">Secure account recovery</div><h2 style="margin:7px 0">Choose a new password</h2>
      <p class="subtle">Set a new password for your PlotMark administrator account.</p><form id="recovery-form">
      ${field('New password','password','password','','required minlength="8" autocomplete="new-password"')}
      ${field('Confirm new password','confirm','password','','required minlength="8" autocomplete="new-password"')}
      <p id="recovery-error" class="notice error" hidden></p><button class="primary">Save new password</button></form></main>`;
    bindHeader();$('recovery-form').onsubmit=async e=>{
      e.preventDefault();const f=new FormData(e.target),b=e.target.querySelector('button');
      const password=String(f.get('password')||''),confirm=String(f.get('confirm')||'');
      const errorBox=$('recovery-error');errorBox.hidden=true;
      if(password.length<8||password!==confirm){errorBox.textContent=password!==confirm?'The passwords do not match.':'Use at least 8 characters.';errorBox.hidden=false;return;}
      b.disabled=true;b.textContent='Saving…';
      const {error}=await db.auth.updateUser({password});
      if(error){errorBox.textContent=error.message;errorBox.hidden=false;b.disabled=false;b.textContent='Save new password';return;}
      toast('Password updated successfully.');recoveryMode=false;history.replaceState(null,'',window.PLOTMARK_ADMIN_PAGE?'/dashboard':'/');await adminRoute();
    };
  }
  function login(err=''){
    if(window.PLOTMARK_ADMIN_PAGE)history.replaceState(null,'','/login');
    app.innerHTML=adminLoginHeader()+`<main class="login"><div class="eyebrow">PlotMark workspace</div><h2 style="margin:7px 0">Admin sign in</h2>
      <p class="subtle">Use your authorized PlotMark account.</p><form id="login-form">
      ${field('Email','email','email','','required autocomplete="username"')}
      ${field('Password','password','password','','required autocomplete="current-password"')}
      <p id="login-error" class="notice error" ${err?'':'hidden'}>${esc(err)}</p><button class="primary">Sign in</button>
      <button type="button" class="text-button" id="forgot-password">Forgot password?</button></form></main>`;
    bindHeader();
    $('forgot-password').onclick=async()=>{
      const email=$('login-form').elements.email.value.trim();const box=$('login-error');
      if(!email){box.textContent='Enter your admin email first.';box.hidden=false;return;}
      const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:(window.PLOTMARK_ADMIN_URL||location.origin+'/')});
      box.textContent=error?error.message:'If the account exists, a password reset email has been sent.';box.hidden=false;
    };
    $('login-form').onsubmit=async e=>{
      e.preventDefault();const f=new FormData(e.target);const b=e.target.querySelector('button.primary');b.disabled=true;
      const {error}=await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});
      if(error){$('login-error').hidden=false;$('login-error').textContent=error.message;b.disabled=false;}else await adminRoute();
    };
  }
  async function adminPage(){
    if(window.PLOTMARK_ADMIN_PAGE)history.replaceState(null,'','/dashboard');
    const allSections=['Overview','Submissions','Properties','Deals & transactions','Business settings','Website & Contact','Advertisements','Owners & contacts','Property images','Property features','Unlinked photos','Website settings','Admin users','Activity logs'];
    const navItem=(label,icon)=>`<button type="button" data-admin-section="${esc(label)}" class="${label===adminSection?'active':''}"><span class="admin-nav-icon">${icon}</span><span>${esc(label)}</span></button>`;
    app.innerHTML=header(true)+`<div class="admin-layout">
      <aside class="sidebar" aria-label="Admin navigation">
        <div class="sidebar-label">WORKSPACE</div>
        ${navItem('Overview','⌂')}${navItem('Submissions','▤')}${navItem('Properties','▦')}${navItem('Deals & transactions','⇄')}
        <div class="sidebar-label">MANAGEMENT</div>
        ${allSections.filter(x=>!['Overview','Submissions','Properties','Deals & transactions'].includes(x)).map(x=>navItem(x,'◦')).join('')}
      </aside>
      <main class="adminmain" id="admin-main"><div class="admin-loading"><span class="loading-dot"></span> Loading workspace…</div></main>
      <nav class="admin-bottomnav" aria-label="Main navigation">
        ${navItem('Overview','⌂')}${navItem('Submissions','▤')}${navItem('Properties','▦')}${navItem('Deals & transactions','⇄')}
        <button type="button" data-admin-more="true"><span class="admin-nav-icon">☰</span><span>More</span></button>
      </nav>
      <div class="admin-more-panel" id="admin-more-panel" hidden>
        <div class="admin-more-head"><strong>More tools</strong><button type="button" id="close-admin-more">✕</button></div>
        ${allSections.filter(x=>!['Overview','Submissions','Properties','Deals & transactions'].includes(x)).map(x=>navItem(x,'◦')).join('')}
      </div>
    </div>`;
    bindHeader();
    document.querySelectorAll('[data-admin-section]').forEach(b=>b.onclick=()=>{adminSection=b.dataset.adminSection;adminPage();});
    $('close-admin-more')?.addEventListener('click',()=>{$('admin-more-panel').hidden=true;});
    document.querySelector('[data-admin-more]')?.addEventListener('click',()=>{$('admin-more-panel').hidden=!$('admin-more-panel').hidden;});
    const current=adminSection;
    try{
      if(current==='Business settings'){businessSettings();return;}
      if(current==='Website & Contact'){websiteContactSettings();return;}
      if(current==='Unlinked photos'){await unlinkedPhotosPage();return;}
      if(current==='Overview'){
        const activeAdsNow=new Date().toISOString();
        const [submissionCount,propertyCount,adCount,pendingResult,pendingCount,activeAdCount]=await Promise.all([
          db.from('submissions').select('*',{count:'exact',head:true}),
          db.from('properties').select('*',{count:'exact',head:true}),
          db.from('advertisements').select('*',{count:'exact',head:true}),
          db.from('submissions').select('submission_id,submission_code,title,neighborhood,category,submission_type,photo_paths,created_at').eq('status','pending').order('created_at',{ascending:false}).limit(3),
          db.from('submissions').select('*',{count:'exact',head:true}).eq('status','pending'),
          db.from('advertisements').select('*',{count:'exact',head:true}).eq('status','active').eq('payment_status','paid').lte('starts_at',activeAdsNow).gte('ends_at',activeAdsNow)
        ]);
        const failure=[submissionCount,propertyCount,adCount,pendingResult,pendingCount,activeAdCount].find(x=>x.error);
        if(failure)throw failure.error;
        if(current!==adminSection)return;
        const pending=pendingResult.data||[];
        const pendingCards=await Promise.all(pending.map(async p=>{
          const path=(p.photo_paths||[])[0];
          if(!path)return p;
          try{const signed=await db.storage.from(cfg.pendingBucket).createSignedUrl(path,600);return {...p,_thumb:signed.error?null:signed.data?.signedUrl};}
          catch{return p;}
        }));
        $('admin-main').innerHTML=`
          <div class="admin-page-heading"><div><div class="eyebrow">WORKSPACE OVERVIEW</div><h2>Dashboard</h2></div></div>
          <div class="admin-quick-actions">
            <button class="primary" id="review-queue">Review submissions <span class="count-bubble">${pendingCount.count??0}</span></button>
            <button id="new-admin-property">＋ &nbsp;New Property</button>
            <button id="admin-filter">▽ &nbsp;Filter</button>
          </div>
          <section class="admin-stats-grid" aria-label="Workspace statistics">
            <article class="admin-stat-card"><div class="admin-stat-top"><span>Submissions</span></div><strong>${submissionCount.count??0}</strong><small class="admin-stat-trend">↗ +${pendingCount.count??0} pending review</small></article>
            <article class="admin-stat-card"><div class="admin-stat-top"><span>Properties</span><span class="admin-stat-icon">▦</span></div><strong>${propertyCount.count??0}</strong></article>
            <article class="admin-stat-card admin-ad-stat"><div class="admin-stat-top"><span>Advertisements</span><span class="admin-stat-icon">⚑</span></div><strong>${adCount.count??0}</strong></article>
          </section>
          <section class="admin-activity-strip"><div><strong>${pendingCount.count??0}</strong><span>Pending Reviews</span></div><div><strong>${activeAdCount.count??0}</strong><span>Active Ads</span></div></section>
          <section class="admin-pending-section">
            <div class="admin-section-heading"><h3>Pending Submissions</h3><button type="button" class="text-button" id="all-pending">View all →</button></div>
            <div class="admin-pending-list">${pendingCards.length?pendingCards.map((p,i)=>`<article class="admin-pending-card">
              <div class="admin-pending-thumb">${p._thumb?'<img src="'+esc(p._thumb)+'" alt="">':p.category==='House'?'⌂':p.category==='Shop'?'▣':p.category==='Plot'?'▱':'▦'}</div>
              <div class="admin-pending-info"><span class="admin-pending-status">Pending Review</span><strong>${esc(p.title||'Untitled property')}</strong><small>⌖ ${esc(p.neighborhood||'Shahdadpur')}</small></div>
              <div class="admin-pending-actions"><button type="button" class="primary" data-pending-review="${esc(p.submission_id)}">Approve</button><button type="button" data-pending-details="${esc(p.submission_id)}">View Details</button></div>
            </article>`).join(''):'<div class="admin-empty"><span>✓</span><strong>All caught up</strong><p>No pending submissions right now.</p></div>'}</div>
          </section>`;
        $('review-queue').onclick=()=>{adminSection='Submissions';adminPage();};
        $('all-pending').onclick=()=>{adminSection='Submissions';adminPage();};
        $('new-admin-property').onclick=()=>{adminSection='Properties';adminPage().then(()=>setTimeout(()=>$('new-record')?.click(),0));};
        $('admin-filter').onclick=()=>{adminSection='Submissions';adminPage().then(()=>setTimeout(()=>$('record-search')?.focus(),0));};
        document.querySelectorAll('[data-pending-review],[data-pending-details]').forEach(btn=>btn.onclick=async()=>{const id=btn.dataset.pendingReview||btn.dataset.pendingDetails;const row=pending.find(x=>x.submission_id===id);if(row)review(row);});
        return;
      }
      const [table,key]=sections[current];
      const data=await fetchAllAdminRows(()=>{
        let paged=db.from(table).select('*');
        if(table==='submissions'||table==='properties')paged=paged.in('submission_type',['Sale','Rent']);
        return paged;
      });
      if(current!==adminSection)return;
      adminRows=data||[];
      if(current==='Submissions'&&adminRows.length){
        const properties=await fetchAllAdminRows(()=>db.from('properties').select('public_id,approval_status,is_active,status').in('submission_type',['Sale','Rent']));
        const byPublicId=new Map((properties||[]).map(p=>[p.public_id,p]));
        adminRows=adminRows.map(row=>{
          const publicId='PM-'+String(row.submission_id||'').replaceAll('-','').slice(0,12).toUpperCase();
          const listing=byPublicId.get(publicId);
          let listingState='Not published';
          if(listing){if(listing.status==='Sold'||listing.status==='Leased')listingState=listing.status;else if(!listing.is_active)listingState='Inactive';else if(listing.approval_status==='approved')listingState='Live';else listingState='Draft';}
          return {...row,_listingState:listingState};
        });
      }
      renderAdminRecords(current);
    }catch(e){if($('admin-main'))$('admin-main').innerHTML=`<div class="admin-error"><h2>${esc(current)}</h2><p class="notice error">${esc(error(e))}</p></div>`;}
  }
  async function listStorageImages(bucketName,prefix=''){
    const bucket=db.storage.from(bucketName),files=[];
    const walk=async(dir)=>{
      let offset=0;
      while(true){
        const {data,error:e}=await bucket.list(dir,{limit:1000,offset,sortBy:{column:'name',order:'asc'}});
        if(e)throw e;
        for(const item of data||[]){
          const path=dir?dir+'/'+item.name:item.name;
          if(item.id===null){
            if(bucketName===cfg.publicBucket&&path==='media/ads')continue;
            await walk(path);
          }else if(/\.(jpe?g|png|webp)$/i.test(item.name)){
            files.push({bucket:bucketName,path,name:item.name,created_at:item.created_at||item.updated_at||null,metadata:item.metadata||{}});
          }
        }
        if(!data||data.length<1000)break;
        offset+=data.length;
      }
    };
    await walk(prefix);
    return files;
  }
  async function fetchAllAdminRows(makeQuery){
    const rows=[];let from=0;
    while(true){
      const {data,error:e}=await makeQuery().range(from,from+999);
      if(e)throw e;
      rows.push(...(data||[]));
      if(!data||data.length<1000)break;
      from+=1000;
    }
    return rows;
  }
  async function unlinkedPhotosPage(){
    const main=$('admin-main');
    main.innerHTML='<div class="eyebrow">Storage maintenance</div><h2>Unlinked Photos & Status</h2><p class="subtle">Dono property photo buckets scan ho rahe hain. Har photo ke saath uska listing status show hoga. Live listing ki original photo protected rahegi; sirf confirmed duplicate original ya non-live/extra photo delete ki ja sakti hai.</p><p class="subtle">Scanning storage and matching database records…</p>';
    const [submissions,properties,imageRows,advertisements,pendingFiles,publicFiles]=await Promise.all([
      fetchAllAdminRows(()=>db.from('submissions').select('submission_id,submission_code,title,status,photo_paths')),
      fetchAllAdminRows(()=>db.from('properties').select('id,public_id,title,approval_status,is_active,status,submission_type,category')),
      fetchAllAdminRows(()=>db.from('property_images').select('image_id,property_id,submission_id,object_path,image_url,is_cover,sort_order')),
      fetchAllAdminRows(()=>db.from('advertisements').select('media_url')),
      listStorageImages(cfg.pendingBucket,'pending'),
      listStorageImages(cfg.publicBucket,'')
    ]);
    const byPublicId=new Map((properties||[]).map(p=>[p.public_id,p]));
    const submissionRefs=new Map(),imageRefs=new Map();
    for(const sub of submissions||[])for(const path of sub.photo_paths||[]){
      if(!path)continue;
      if(!submissionRefs.has(path))submissionRefs.set(path,[]);
      submissionRefs.get(path).push(sub);
    }
    for(const row of imageRows||[]){
      if(!row.object_path)continue;
      if(!imageRefs.has(row.object_path))imageRefs.set(row.object_path,[]);
      imageRefs.get(row.object_path).push(row);
    }
    const listingForSubmission=sub=>{
      const id='PM-'+String(sub.submission_id||'').replaceAll('-','').slice(0,12).toUpperCase();
      return byPublicId.get(id)||null;
    };
    const stateOf=p=>{
      if(!p)return 'Not published';
      if(p.status==='Sold'||p.status==='Leased')return p.status;
      if(!p.is_active||p.status==='Inactive')return 'Inactive';
      if(p.approval_status==='rejected')return 'Rejected';
      if(p.approval_status!=='approved')return 'Draft';
      return 'Live';
    };
    const adMediaPaths=new Set((advertisements||[]).map(ad=>{
      const url=String(ad.media_url||''),marker='/storage/v1/object/public/'+cfg.publicBucket+'/',at=url.indexOf(marker);
      return at>=0?decodeURIComponent(url.slice(at+marker.length)):'';
    }).filter(Boolean));
    const files=[...(pendingFiles||[]),...(publicFiles||[]).filter(file=>!adMediaPaths.has(file.path)&&!file.path.startsWith('media/ads/')&&(!file.path.startsWith('media/')||imageRefs.has(file.path)))];
    for(const file of files){
      file.imageRows=imageRefs.get(file.path)||[];
      file.submissionRefs=submissionRefs.get(file.path)||[];
      file.relatedSubmissionIds=[...new Set(file.submissionRefs.map(x=>x.submission_id))];
      file.canDelete=false;file.group='extra';file.status='Extra / Unlinked';file.listingLabel='No database link';
      if(file.imageRows.length){
        const states=file.imageRows.map(row=>stateOf(properties.find(p=>p.id===row.property_id)));
        const linkedLiveSubmission=file.submissionRefs.some(sub=>stateOf(listingForSubmission(sub))==='Live');
        const liveIndex=states.findIndex(x=>x==='Live');
        if(liveIndex>=0||linkedLiveSubmission){file.status='Live listing';file.group='live';file.canDelete=false;}
        else{file.status='Not live · '+(states[0]||'Not published');file.group='not-live';file.canDelete=true;}
        const row=file.imageRows[0],property=properties.find(p=>p.id===row.property_id);
        file.listingLabel=property?.title||property?.public_id||'Listing record';
        file.relatedImageIds=file.imageRows.map(x=>x.image_id);
      }else if(file.submissionRefs.length){
        const refs=file.submissionRefs.map(sub=>({sub,property:listingForSubmission(sub)}));
        const liveRefs=refs.filter(x=>stateOf(x.property)==='Live');
        const duplicateLiveOriginal=file.bucket===cfg.pendingBucket&&liveRefs.length===refs.length&&liveRefs.length>0&&liveRefs.every(({sub,property})=>(imageRows||[]).some(row=>row.property_id===property.id&&row.submission_id===sub.submission_id&&row.object_path.split('/').pop()===file.path.split('/').pop()));
        if(duplicateLiveOriginal){
          file.status='Live · duplicate pending original';file.group='live-duplicate';file.canDelete=true;
          file.listingLabel=liveRefs.map(x=>x.property.title||x.property.public_id).join(', ');
        }else if(liveRefs.length){
          file.status='Live listing · source protected';file.group='live';file.canDelete=false;
          file.listingLabel=liveRefs.map(x=>x.property?.title||x.property?.public_id||'Live listing').join(', ');
        }else{
          const states=refs.map(x=>x.sub.status==='pending'?'Pending':x.sub.status==='rejected'?'Rejected':x.sub.status==='approved'&&!x.property?'Approved · not published':stateOf(x.property));
          file.status=[...new Set(states)].join(' / ');file.group='not-live';file.canDelete=true;
          file.listingLabel=refs.map(x=>x.sub.title||x.sub.submission_code).join(', ');
        }
        file.relatedSubmissionIds=[...new Set(file.submissionRefs.map(x=>x.submission_id))];
      }
    }
    if(adminSection!=='Unlinked photos')return;
    let activeFilter='All',currentPage=1;
    const pageSize=24;
    const counts={All:files.length,Live:files.filter(f=>f.group==='live'||f.group==='live-duplicate').length,'Not live':files.filter(f=>f.group==='not-live').length,Extra:files.filter(f=>f.group==='extra').length};
    const draw=async()=>{
      const filtered=activeFilter==='All'?files:files.filter(f=>activeFilter==='Live'?(f.group==='live'||f.group==='live-duplicate'):activeFilter==='Not live'?f.group==='not-live':f.group==='extra');
      const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize));
      currentPage=Math.min(currentPage,totalPages);
      const pageFiles=filtered.slice((currentPage-1)*pageSize,currentPage*pageSize);
      const cards=await Promise.all(pageFiles.map(async file=>{
        const {data,error:signError}=await db.storage.from(file.bucket).createSignedUrl(file.path,3600);
        const src=!signError?data.signedUrl:'',size=Number(file.metadata.size)||0,index=files.indexOf(file);
        const deleteLabel=file.group==='live-duplicate'?'Remove duplicate original':'Delete non-live / extra photo';
        return '<article class="record"><div class="record-body">'+(src?'<img src="'+esc(src)+'" alt="Property photo" style="width:100%;max-height:210px;object-fit:contain;border-radius:10px;background:#eef2ef">':'<p class="notice">Preview unavailable</p>')+'<div style="display:flex;flex-wrap:wrap;gap:7px;margin:9px 0">'+statusChip(file.status)+'</div><strong>'+esc(file.name)+'</strong><p class="subtle">'+esc(file.bucket)+' · '+(size?(size/1024).toFixed(1)+' KB · ':'')+esc(file.created_at?new Date(file.created_at).toLocaleString():'Upload date unavailable')+'</p><p class="subtle">Related: '+esc(file.listingLabel)+'</p>'+(file.canDelete?'<button type="button" class="danger" data-delete-photo="'+index+'">'+deleteLabel+'</button>':'<p class="subtle">Protected: live listing ki linked photo yahan se delete nahi ho sakti.</p>')+'</div></article>';
      }));
      const from=filtered.length?(currentPage-1)*pageSize+1:0,to=Math.min(currentPage*pageSize,filtered.length);
      main.innerHTML='<div class="eyebrow">Storage maintenance</div><h2>Unlinked Photos & Status ('+files.length+')</h2><p class="subtle">Live, non-live aur extra photos alag status ke saath. Live listing ki photo protected hai; live duplicate pending original sirf tab removable hai jab uski public copy verify ho.</p><div class="tabs" style="margin:14px 0">'+['All','Live','Not live','Extra'].map(name=>'<button type="button" data-photo-filter="'+name+'" class="'+(activeFilter===name?'active':'')+'">'+name+' ('+counts[name]+')</button>').join('')+'</div><div class="records">'+(cards.length?cards.join(''):'<p class="notice">Is filter mein koi photo nahi mili.</p>')+'</div><div class="photo-pagination"><span>Showing '+from+'–'+to+' of '+filtered.length+' · Page '+currentPage+' of '+totalPages+'</span><div><button type="button" class="secondary" data-photo-page="prev" '+(currentPage===1?'disabled':'')+'>Previous</button><button type="button" class="secondary" data-photo-page="next" '+(currentPage===totalPages?'disabled':'')+'>Next</button></div></div><button class="secondary" id="refresh-unlinked">Scan again</button>';
      main.querySelectorAll('[data-photo-filter]').forEach(button=>button.onclick=()=>{activeFilter=button.dataset.photoFilter;currentPage=1;draw();});
      main.querySelector('[data-photo-page="prev"]').onclick=()=>{currentPage=Math.max(1,currentPage-1);draw();};
      main.querySelector('[data-photo-page="next"]').onclick=()=>{currentPage=Math.min(totalPages,currentPage+1);draw();};
      main.querySelector('#refresh-unlinked').onclick=()=>adminPage();
      main.querySelectorAll('[data-delete-photo]').forEach(button=>button.onclick=async()=>{
        const file=files[Number(button.dataset.deletePhoto)];
        if(!file||!file.canDelete)return;
        const confirmText=file.group==='live-duplicate'?'Is live listing ki public copy verify ho chuki hai. Pending storage wali duplicate original delete kar dein?':'Yeh photo kisi live listing ki protected photo nahi hai. Database references aur Storage file permanently delete kar dein?';
        if(!window.confirm(confirmText))return;
        button.disabled=true;
        try{
          for(const submissionId of file.relatedSubmissionIds||[]){
            const sub=submissions.find(x=>x.submission_id===submissionId);
            if(!sub)continue;
            const next=(sub.photo_paths||[]).filter(path=>path!==file.path);
            const updated=await db.from('submissions').update({photo_paths:next}).eq('submission_id',submissionId);
            if(updated.error)throw updated.error;
          }
          if(file.relatedImageIds?.length){
            const deleted=await db.from('property_images').delete().in('image_id',file.relatedImageIds);
            if(deleted.error)throw deleted.error;
          }
          const removed=await db.storage.from(file.bucket).remove([file.path]);
          if(removed.error)throw removed.error;
          await log('delete','property_photo_inventory',file.bucket+':'+file.path);
          toast('Photo aur uske database references delete ho gaye.');
          await adminPage();
        }catch(err){toast('Delete failed: '+error(err));await adminPage();}
      });
    };
    await draw();
  }
  function statusChip(label){
    const value=String(label||'').toLowerCase();
    const palette=value==='approved'||value==='live'||value==='active'?['#e5f5ec','#17633b']:value==='pending'||value==='draft'?['#fff4d6','#805400']:value==='rejected'||value==='inactive'||value==='sold'||value==='leased'?['#fce9e7','#9b3028']:['#edf1ef','#46534d'];
    return '<span style="display:inline-flex;align-items:center;padding:5px 9px;border-radius:999px;background:'+palette[0]+';color:'+palette[1]+';font-size:12px;font-weight:700;white-space:nowrap">'+esc(label)+'</span>';
  }
  function renderAdminRecords(section){
    const [table,key,fields]=sections[section];
    const main=$('admin-main');
    main.innerHTML=`<div class="eyebrow">Management</div><div class="sectionhead"><h2>${esc(section)}</h2>
      ${!['Submissions','Activity logs','Admin users'].includes(section)?'<button class="primary" id="new-record">＋ Add record</button>':''}</div>
      ${field('Search records','record-search','search','','id="record-search" placeholder="Search…"')}<div id="records"></div>`;
    const draw=()=>{
      const q=$('record-search').value.toLowerCase();const rows=adminRows.filter(r=>JSON.stringify(r).toLowerCase().includes(q));
      $('records').innerHTML=rows.length?rows.map(r=>`<article class="record"><strong>${esc(r.title||r.name||r.full_name||r.advertiser_name||r.setting_key||r.action||r[key])}</strong>
        ${section==='Submissions'?'<div style="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0">'+statusChip(r.status)+' '+statusChip(r._listingState)+'</div>':section==='Properties'?'<div style="display:flex;flex-wrap:wrap;gap:7px;margin:10px 0">'+statusChip(r.approval_status)+' '+statusChip(r.is_active?(r.status==='Available'?'Active':r.status):'Inactive')+'</div>':''}
        <p class="subtle">${fields.slice(0,5).filter(k=>r[k]!=null).map(k=>esc(k.replaceAll('_',' '))+': '+esc(typeof r[k]==='object'?JSON.stringify(r[k]):r[k])).join(' · ')}</p>
        <div class="formactions">${section==='Submissions'?'<button data-action="review">Review</button><button data-action="edit">Correct details</button><button data-action="verifications">Verifications</button>':section==='Activity logs'?'':'<button data-action="edit">Edit</button>'}${['Properties','Property images','Advertisements'].includes(section)?'<button type="button" data-action="delete" class="danger">Delete</button>':''}</div></article>`).join(''):'<p class="notice">No records found.</p>';
      [...$('records').querySelectorAll('.record')].forEach((el,i)=>{
        el.querySelector('[data-action="review"]')?.addEventListener('click',()=>review(rows[i]));
        el.querySelector('[data-action="verifications"]')?.addEventListener('click',()=>manageSubmissionVerifications(rows[i]));
        el.querySelector('[data-action="edit"]')?.addEventListener('click',()=>editRecord(section,rows[i]));
        el.querySelector('[data-action="delete"]')?.addEventListener('click',()=>deleteAdminRecord(section,rows[i]));
      });
    };
    $('record-search').oninput=draw;draw();if($('new-record'))$('new-record').onclick=()=>editRecord(section,null);
  }
  async function manageSubmissionVerifications(submission){
    const types={phone:'Contact Verification',documents:'Documents Verification',physical_visit:'Physical Visit'};
    const load=async()=>{
      const {data,error:e}=await db.from('verification_records').select('*').eq('submission_id',submission.submission_id).order('created_at',{ascending:false});
      if(e)throw e;
      const rows=data||[];
      openModal('Submission verifications',`<p class="eyebrow">${esc(submission.submission_code||submission.submission_id)}</p><h3>${esc(submission.title)}</h3><p class="subtle">Manage all three verification checks for this submission. Only records marked Verified appear as public badges.</p><div class="verification-admin-list">${Object.entries(types).map(([type,label])=>{const r=rows.find(x=>x.verification_type===type);return `<section class="record"><strong>${label}</strong><p class="subtle">Status: <b>${esc(r?.status||'Not started')}</b>${r?.verified_at?' · '+esc(new Date(r.verified_at).toLocaleString()):''}</p>${r?.notes?'<p>'+esc(r.notes)+'</p>':''}<div class="formactions">${r?`<button type="button" data-ver-status="${type}" data-status="pending">Pending</button><button type="button" data-ver-status="${type}" data-status="verified">Verified</button><button type="button" data-ver-status="${type}" data-status="rejected">Rejected</button><button type="button" class="danger" data-ver-delete="${r.verification_id}">Delete</button>`:`<button type="button" data-ver-add="${type}">Add verification</button>`}</div></section>`;}).join('')}</div><p id="verification-error" class="notice error" hidden></p>`);
      document.querySelectorAll('[data-ver-add]').forEach(btn=>btn.onclick=()=>addSubmissionVerification(submission,btn.dataset.verAdd));
      document.querySelectorAll('[data-ver-status]').forEach(btn=>btn.onclick=async()=>{try{const type=btn.dataset.verStatus,status=btn.dataset.status;const row=rows.find(x=>x.verification_type===type);if(!row)return;const patch={status,verified_by:status==='verified'?adminUser.id:null,verified_at:status==='verified'?new Date().toISOString():null};const result=await db.from('verification_records').update(patch).eq('verification_id',row.verification_id);if(result.error)throw result.error;await log('update','verification_records',row.verification_id);await load();}catch(err){const el=$('verification-error');if(el){el.hidden=false;el.textContent=error(err);}}});
      document.querySelectorAll('[data-ver-delete]').forEach(btn=>btn.onclick=async()=>{if(!confirm('Delete this verification record permanently?'))return;try{const result=await db.from('verification_records').delete().eq('verification_id',btn.dataset.verDelete);if(result.error)throw result.error;await log('delete','verification_records',btn.dataset.verDelete);await load();}catch(err){const el=$('verification-error');if(el){el.hidden=false;el.textContent=error(err);}}});
    };
    try{await load();}catch(err){toast('Unable to load verifications: '+error(err));}
  }
  function addSubmissionVerification(submission,type){
    const labels={phone:'Contact Verification',documents:'Documents Verification',physical_visit:'Physical Visit'};
    openModal('Add '+labels[type],`<form id="verification-add-form">${select('Status','status',['pending','verified','rejected'],'pending')}${area('Admin notes','notes','','') }<p id="verification-add-error" class="notice error" hidden></p><div class="formactions"><button class="primary">Save verification</button></div></form>`);
    $('verification-add-form').onsubmit=async e=>{e.preventDefault();const fd=new FormData(e.target),status=fd.get('status');const btn=e.target.querySelector('button.primary');btn.disabled=true;try{const publicId='PM-'+submission.submission_id.replaceAll('-','').slice(0,12).toUpperCase();const property=await db.from('properties').select('id').eq('public_id',publicId).maybeSingle();if(property.error)throw property.error;const result=await db.from('verification_records').insert({submission_id:submission.submission_id,property_id:property.data?.id||null,verification_type:type,status,notes:fd.get('notes')||null,verified_by:status==='verified'?adminUser.id:null,verified_at:status==='verified'?new Date().toISOString():null});if(result.error)throw result.error;await log('create','verification_records',submission.submission_id);await manageSubmissionVerifications(submission);}catch(err){const el=$('verification-add-error');el.hidden=false;el.textContent=error(err);btn.disabled=false;}};
  }
  async function deleteAdminRecord(section,row){
    const label=section==='Properties'?(row.public_id||row.title||row.id):section==='Advertisements'?(row.title||row.advertiser_name||row.ad_id):'this property photo';
    if(!window.confirm(section==='Properties'
      ?'Permanently delete '+label+'? Its property photos will also be removed from Supabase Storage. Deal history and the original submission record will be retained.'
      :section==='Advertisements'?'Permanently delete advertisement '+label+' and its uploaded media?':'Permanently delete this photo and its Supabase Storage file?'))return;
    try{
      let storageCleanupFailed=false;
      if(section==='Property images'){
        if(!row.object_path)throw Error('Storage object path is missing; deletion stopped to avoid leaving an untracked file.');
        const result=await db.from('property_images').delete().eq('image_id',row.image_id);
        if(result.error)throw result.error;
        const removed=await db.storage.from(cfg.publicBucket).remove([row.object_path]);
        if(removed.error){storageCleanupFailed=true;console.warn('Deleted photo row; orphaned storage file needs review:',removed.error);}
      }else if(section==='Advertisements'){
        const url=String(row.media_url||'');
        const marker='/storage/v1/object/public/'+cfg.publicBucket+'/';
        const at=url.indexOf(marker);
        const paused=await db.from('advertisements').update({status:'paused'}).eq('ad_id',row.ad_id);
        if(paused.error)throw paused.error;
        if(at>=0){const path=decodeURIComponent(url.slice(at+marker.length));const removed=await db.storage.from(cfg.publicBucket).remove([path]);if(removed.error)throw removed.error;}
        const deleted=await db.from('advertisements').delete().eq('ad_id',row.ad_id);
        if(deleted.error)throw deleted.error;
      }else if(section==='Properties'){
        const {data:images,error:imageError}=await db.from('property_images').select('object_path,submission_id').eq('property_id',row.id);
        if(imageError)throw imageError;
        const publicPaths=[...new Set((images||[]).map(x=>x.object_path).filter(Boolean))];
        const submissionIds=[...new Set((images||[]).map(x=>x.submission_id).filter(Boolean))];
        const pendingPaths=[];
        for(const submissionId of submissionIds){
          const {data:submission,error:submissionError}=await db.from('submissions').select('photo_paths').eq('submission_id',submissionId).maybeSingle();
          if(submissionError)throw submissionError;
          pendingPaths.push(...(submission?.photo_paths||[]).filter(Boolean));
        }
        const result=await db.from('properties').delete().eq('id',row.id);
        if(result.error)throw result.error;
        for(const submissionId of submissionIds){
          const cleared=await db.from('submissions').update({photo_paths:[]}).eq('submission_id',submissionId);
          if(cleared.error)throw cleared.error;
        }
        if(publicPaths.length){const removed=await db.storage.from(cfg.publicBucket).remove(publicPaths);if(removed.error){storageCleanupFailed=true;console.warn('Public photo cleanup needs review:',removed.error);}}
        const uniquePending=[...new Set(pendingPaths)];
        if(uniquePending.length){const removed=await db.storage.from(cfg.pendingBucket).remove(uniquePending);if(removed.error){storageCleanupFailed=true;console.warn('Pending photo cleanup needs review:',removed.error);}}
      }else return;
      await log('delete',section==='Properties'?'properties':section==='Advertisements'?'advertisements':'property_images',section==='Properties'?row.id:section==='Advertisements'?row.ad_id:row.image_id);
      if(section==='Advertisements')await refreshHomepageAd().catch(()=>{});
      toast(storageCleanupFailed?'Database records deleted; some Storage files remain in Unlinked Photos.':section==='Properties'?'Listing deleted; its stored photos were removed.':section==='Advertisements'?'Advertisement and uploaded media deleted.':'Photo and stored file deleted.');
      await adminPage();
    }catch(err){
      toast('Delete failed: '+error(err));
      await adminPage();
    }
  }
  function editRecord(section,row){
    const [table,key,fields]=sections[section];
    const inputs=fields.filter(k=>!(section==='Submissions'&&k==='status')).map(k=>{
      const value=row?.[k]??'';
      if(k==='neighborhood')return select('Area / neighborhood',k,[...new Set([...cityAreas,...(value?[String(value)]:[])])],value);
      if(k==='status'&&section==='Properties')return select('Listing status',k,['Available','Sold','Leased','Inactive'],value||'Available');
      if(bools.includes(k))return select(k.replaceAll('_',' '),k,['true','false'],String(value===''?true:value));
      if(k==='setting_value'||k==='contact_role')return area(k.replaceAll('_',' '),k,value===''?'':JSON.stringify(value));
      if(k==='payment_terms'){let formatted=value;try{formatted=typeof value==='string'?JSON.stringify(JSON.parse(value),null,2):JSON.stringify(value,null,2);}catch{}return area('Payment terms (JSON)',k,formatted||'');}
      if(enums[k]&&!(k==='status'||k==='category'||k==='verification_status'))return select(k.replaceAll('_',' '),k,enums[k],value);
      if(k==='status'&&section==='Advertisements')return select('Status',k,['scheduled','active','paused','completed'],value);
      if(k==='status'&&section==='Verification records')return select('Status',k,['pending','verified','rejected'],value);
      if(k==='verification_status')return select('Verification status',k,['unverified','documents_received','physically_verified'],value);
      if(k==='category')return select('Category',k,categories,value);
      if(k==='role')return select('Role',k,['admin'],value);
      if(k==='deal_type')return select('Deal type',k,['Sale','Rent'],value);
      if(k==='commission_payer_role')return select('Commission payer',k,['Seller','Buyer','Landlord','Tenant'],value|| (row?.deal_type==='Rent'?'Landlord':'Seller'));
      if(section==='Advertisements'&&['starts_at','ends_at'].includes(k)){
        const d=value?new Date(value):null;
        const local=d&&!Number.isNaN(d.getTime())?new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16):'';
        return field(k==='starts_at'?'Start date':'End date',k,'datetime-local',local,'required');
      }
      return field(k.replaceAll('_',' '),k,nums.includes(k)?'number':'text',value,nums.includes(k)?'step="any" min="0"':'');
    }).join('');
    const media=section==='Advertisements'||section==='Property images';
    openModal((row?'Edit ':'Add ')+section,`<form id="record-form"><div class="formgrid">${!row&&key==='setting_key'?field('Setting key',key,'text','','required'):''}${inputs}
      ${media?'<label class="field full"><span>Upload media</span><input name="media_file" type="file" accept="image/jpeg,image/png,image/webp,video/mp4"></label>':''}</div>
      <p id="record-error" class="notice error" hidden></p><div class="formactions"><button class="primary">Save</button></div></form>`);
    $('record-form').onsubmit=async e=>{
      e.preventDefault();const f=new FormData(e.target),changes={};let uploadedMediaPath=null;
      try{
        for(const [k,v] of f.entries()){
          if(k==='media_file')continue;
          if(bools.includes(k))changes[k]=v==='true';
          else if(nums.includes(k))changes[k]=v===''?null:Number(v);
          else if(k==='setting_value'||k==='contact_role')changes[k]=JSON.parse(v||'null');
          else if(k==='payment_terms'){const raw=String(v||'').trim();if(!raw)changes[k]=null;else{const parsed=JSON.parse(raw);if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw Error('Payment terms must be a valid JSON object.');changes[k]=JSON.stringify(parsed);}}
          else changes[k]=v===''?null:v;
        }
        const file=f.get('media_file');
        if(file?.size){
          if(!['image/jpeg','image/png','image/webp','video/mp4'].includes(file.type))throw Error('Use a JPEG, PNG, WebP or MP4 file.');
          if(file.size>(section==='Property images'?10:20)*1024*1024)throw Error(section==='Property images'?'Property photos must be up to 10 MB each.':'Advertisement media must be up to 20 MB.');
          if(section==='Property images'&&file.type==='video/mp4')throw Error('Property images must be photos.');
          if(section==='Property images'&&!row){
            const propertyId=String(f.get('property_id')||'').trim();
            if(!propertyId)throw Error('Select the property before uploading its photo.');
            const existingCount=await db.from('property_images').select('image_id',{count:'exact',head:true}).eq('property_id',propertyId);
            if(existingCount.error)throw existingCount.error;
            if((existingCount.count||0)>=3)throw Error('A listing can have a maximum of 3 photos.');
          }
          const uploadFile=section==='Property images'?await compressPropertyPhoto(file):file;
          const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4'}[uploadFile.type]||'jpg';
          const path=section==='Advertisements'?'media/ads/'+crypto.randomUUID()+'.'+ext:String(f.get('property_id')||'').trim()+'/'+crypto.randomUUID()+'.'+ext;
          const uploaded=await db.storage.from(cfg.publicBucket).upload(path,uploadFile,{contentType:uploadFile.type});if(uploaded.error)throw uploaded.error;
          uploadedMediaPath=path;
          const url=db.storage.from(cfg.publicBucket).getPublicUrl(path).data.publicUrl;
          if(section==='Advertisements'){changes.media_url=url;changes.media_type=file.type==='video/mp4'?'video':'image';}
          else{changes.object_path=path;changes.image_url=url;}
        }
        if(section==='Advertisements'){
          if(!changes.starts_at||!changes.ends_at||new Date(changes.ends_at)<=new Date(changes.starts_at))throw Error('End date must be after start date.');
          changes.starts_at=new Date(changes.starts_at).toISOString();changes.ends_at=new Date(changes.ends_at).toISOString();
          if(changes.status==='active'&&(changes.payment_status??row?.payment_status)!=='paid')throw Error('Mark the advertisement payment as Paid before activating it.');
          if(changes.status==='active'){
            const {data:active,error:e}=await db.from('advertisements').select('ad_id').eq('status','active');
            if(e)throw e;
            if(active?.some(a=>a.ad_id!==row?.ad_id))throw Error('Pause the current active advertisement first.');
          }
        }
        const result=row?await db.from(table).update(changes).eq(key,row[key]):await db.from(table).insert(changes);
        if(result.error)throw result.error;
        uploadedMediaPath=null;
        if(file?.size&&row&&section==='Property images'&&row.object_path&&changes.object_path!==row.object_path){
          const oldFile=await db.storage.from(cfg.publicBucket).remove([row.object_path]);
          if(oldFile.error)console.warn('Old listing photo cleanup needs review:',oldFile.error);
        }
        if(file?.size&&row&&section==='Advertisements'&&row.media_url&&changes.media_url!==row.media_url){
          const oldUrl=String(row.media_url),marker='/storage/v1/object/public/'+cfg.publicBucket+'/',at=oldUrl.indexOf(marker);
          if(at>=0){const oldPath=decodeURIComponent(oldUrl.slice(at+marker.length));const oldFile=await db.storage.from(cfg.publicBucket).remove([oldPath]);if(oldFile.error)console.warn('Old advertisement media cleanup needs review:',oldFile.error);}
        }
        if(section==='Submissions'&&row){
          const publicId='PM-'+row.submission_id.replaceAll('-','').slice(0,12).toUpperCase();
          const mapped={};for(const [source,target] of [['title','title'],['category','category'],['neighborhood','neighborhood'],['address','address'],['area_value','area'],['area_unit','area_unit'],['asking_price','price'],['price_mode','price_mode'],['description','description'],['bedrooms','bedrooms'],['bathrooms','bathrooms'],['submission_type','submission_type'],['payment_terms','payment_terms']])if(Object.prototype.hasOwnProperty.call(changes,source))mapped[target]=changes[source];
          if(Object.keys(mapped).length){const sync=await db.from('properties').update(mapped).eq('public_id',publicId);if(sync.error)throw sync.error;}
        }
        if(section==='Advertisements'){try{await refreshHomepageAd();}catch{toast('Advertisement saved, but homepage update failed.');}}
        await log(row?'update':'create',table,row?.[key]||changes[key]);modal.close();toast('Record saved');await adminPage();
      }catch(e){
        if(uploadedMediaPath){const cleanup=await db.storage.from(cfg.publicBucket).remove([uploadedMediaPath]);if(cleanup.error)console.warn('Failed media save cleanup needs review:',cleanup.error);}
        $('record-error').hidden=false;$('record-error').textContent=error(e);
      }
    };
    if(section==='Deals & transactions'){
      const f=$('record-form'),calc=()=>{
        const type=f.elements.deal_type.value,amount=Number(f.elements.deal_amount.value)||0;
        const cp=policy(),payer=f.elements.commission_payer_role.value;
        const allowed=type==='Sale'?['Seller','Buyer']:['Landlord','Tenant'];
        if(!allowed.includes(payer))f.elements.commission_payer_role.value=type==='Sale'?'Seller':'Landlord';
        const selected=f.elements.commission_payer_role.value;
        const key=({Seller:'seller',Buyer:'buyer',Landlord:'landlord',Tenant:'tenant'})[selected];
        const rate=cp[key+'_enabled']?Number(cp[key])||0:0;
        f.elements.commission_due.value=String(Math.round(amount*rate/100));
      };
      f.elements.deal_type.onchange=()=>{const type=f.elements.deal_type.value;f.elements.commission_payer_role.value=type==='Sale'?'Seller':'Landlord';calc();};
      f.elements.commission_payer_role.onchange=calc;f.elements.deal_amount.oninput=calc;calc();
    }
  }
  async function deleteSubmissionAndListing(r){
    const publicId='PM-'+r.submission_id.replaceAll('-','').slice(0,12).toUpperCase();
    const {data:property,error:propertyError}=await db.from('properties').select('id').eq('public_id',publicId).maybeSingle();
    if(propertyError)throw propertyError;
    let imageQuery=db.from('property_images').select('object_path');
    imageQuery=property?.id?imageQuery.or('property_id.eq.'+property.id+',submission_id.eq.'+r.submission_id):imageQuery.eq('submission_id',r.submission_id);
    const {data:images,error:imageError}=await imageQuery;
    if(imageError)throw imageError;
    const publicPaths=[...new Set((images||[]).map(x=>x.object_path).filter(Boolean))];
    const pendingPaths=[...new Set((r.photo_paths||[]).filter(Boolean))];
    if(property?.id){
      const deletedProperty=await db.from('properties').delete().eq('id',property.id);
      if(deletedProperty.error)throw deletedProperty.error;
    }
    const deletedSubmission=await db.from('submissions').delete().eq('submission_id',r.submission_id);
    if(deletedSubmission.error)throw deletedSubmission.error;
    // Database rows are removed first; a Storage failure leaves discoverable unlinked objects, not broken live listings.
    let cleanupFailed=false;
    if(publicPaths.length){const removed=await db.storage.from(cfg.publicBucket).remove(publicPaths);if(removed.error){cleanupFailed=true;console.warn('Public photo cleanup needs review:',removed.error);}}
    if(pendingPaths.length){const removed=await db.storage.from(cfg.pendingBucket).remove(pendingPaths);if(removed.error){cleanupFailed=true;console.warn('Pending photo cleanup needs review:',removed.error);}}
    await log('delete','submissions_and_listing',r.submission_id);
    return {cleanupFailed};
  }
  function reviewPaymentTermsHtml(r){
    const plan=paymentTerms(r);
    if(!plan)return '';
    const amount=(label,value)=>value!==null&&value!==undefined&&value!==''?'<div class="payment-review-row"><span>'+esc(label)+'</span><strong>Rs. '+money(value)+'</strong></div>':'';
    if(plan.method==='Installments'){
      const months=Number(plan.installment_months)||0;
      return '<section class="notice payment-review"><strong>Sale installment payment plan</strong><div class="payment-review-grid">'+
        amount('Cash price',plan.cash_price??r.asking_price)+
        amount('Booking / down payment',plan.booking_amount)+
        amount('Monthly installment',plan.monthly_installment)+
        (months?'<div class="payment-review-row"><span>Installment duration</span><strong>'+months+' months</strong></div>':'')+
        amount('Quarterly installment',plan.quarterly_installment)+
        amount('Semi-annual installment',plan.semi_annual_installment)+
        amount('Possession payment',plan.possession_payment)+
        amount('Total installment price',plan.total_installment_price)+
        '</div>'+(plan.notes?'<p class="payment-review-notes">'+esc(plan.notes)+'</p>':'')+'</section>';
    }
    if(plan.method==='RentAdvance'){
      return '<section class="notice payment-review"><strong>Rent advance details</strong><div class="payment-review-grid">'+
        amount('Monthly rent',r.asking_price)+
        amount('Advance amount',plan.advance_amount)+
        (plan.advance_months?'<div class="payment-review-row"><span>Advance months</span><strong>'+esc(plan.advance_months)+'</strong></div>':'')+
        amount('Security deposit',plan.security_deposit)+
        '</div></section>';
    }
    return '<section class="notice payment-review"><strong>Payment details</strong><p>'+esc(JSON.stringify(plan))+'</p></section>';
  }
  async function review(r){
    const listingState=r._listingState||'Not published';
    const isLive=listingState==='Live';
    const isTerminal=['Sold','Leased'].includes(listingState);
    const canApprove=!isLive&&!isTerminal;
    const outcomeLabel=r.submission_type==='Rent'?'Leased':'Sold';
    openModal('Review submission',`<p class="eyebrow">${esc(r.submission_code)}</p><h3>${esc(r.title)}</h3>
      <p class="subtle">${esc(displayType(r.submission_type))} · ${esc(r.category)} · ${esc(r.neighborhood)}</p><p><button type="button" class="secondary" id="correct-submission">Correct listing details</button></p>
      <p class="notice">${esc(r.area_value)} ${esc(r.area_unit)} · ${esc(r.price_mode)} · Rs. ${money(r.asking_price)}</p>
      ${reviewPaymentTermsHtml(r)}
      <p>${esc(r.description)}</p><p class="notice">Private contact · ${esc(r.owner_name)} · ${esc(r.owner_phone)}<br>${esc(r.address)}</p>
      ${r.submission_type==='Sale'?'<p class="notice">Seller Commission Agreement: <strong>'+(r.seller_commission_agreed?'Agreed · '+(r.seller_commission_rate!=null?Number(r.seller_commission_rate)+'%':'Rate not recorded at submission'):'Not agreed')+'</strong>'+(r.seller_commission_agreed_at?' · '+esc(new Date(r.seller_commission_agreed_at).toLocaleString()):'')+'</p>':''}
      <div id="review-images" class="row"></div><form id="review-form">${area('Admin notes','admin_notes',r.admin_notes)}
      <p id="review-error" class="notice error" hidden></p><div class="formactions">
        <button type="submit" class="primary" value="approve" ${canApprove?'':'disabled'}>Approve & publish</button>
        <button type="submit" value="reject" ${isLive||isTerminal?'disabled':''}>Reject</button>
        <button type="submit" value="sold" ${!isLive?'disabled':''}>${outcomeLabel}</button>
        <button type="submit" value="inactive" ${!isLive?'disabled':''}>Inactive</button>
        <button type="submit" value="delete" class="danger">Delete permanently</button>
      </div></form>`);
    $('correct-submission').onclick=()=>editRecord('Submissions',r);
    let reviewPhotoUrls=[];
    for(const path of (r.photo_paths||[]).slice(0,3)){
      const {data}=await db.storage.from(cfg.pendingBucket).createSignedUrl(path,600);
      if(data?.signedUrl)reviewPhotoUrls.push(data.signedUrl);
    }
    if(!reviewPhotoUrls.length&&r.status==='approved'){
      const {data:publishedImages,error:imageError}=await db.from('property_images').select('image_url').eq('submission_id',r.submission_id).order('sort_order');
      if(imageError)throw imageError;
      reviewPhotoUrls=(publishedImages||[]).map(x=>x.image_url).filter(Boolean);
    }
    for(const url of reviewPhotoUrls){
      if($('review-images')){const img=document.createElement('img');img.src=url;img.alt='Submission photo';img.style.cssText='width:110px;height:80px;object-fit:cover;border-radius:8px';$('review-images').append(img);}
    }
    $('review-form').onsubmit=async e=>{
      e.preventDefault();const action=e.submitter?.value,notes=new FormData(e.target).get('admin_notes');
      const confirmation=action==='delete'
        ?'Permanently delete this submission, its property listing, verification records and all linked photos from the database and storage? This cannot be undone.'
        :action==='sold'?'Mark this listing as '+outcomeLabel+' and hide it from the public app?'
        :action==='inactive'?'Mark this listing inactive and hide it from the public app?':'';
      if(confirmation&&!window.confirm(confirmation))return;
      e.target.querySelectorAll('button').forEach(b=>b.disabled=true);
      try{
        if(action==='delete'){
          const deletion=await deleteSubmissionAndListing(r);
          modal.close();toast(deletion.cleanupFailed?'Submission and listing deleted. Some files remain in Unlinked Photos for cleanup.':'Submission, listing, linked records and photos permanently deleted.');await adminPage();return;
        }
        let approvedPropertyId=null;
        if(action==='approve')approvedPropertyId=await publish(r);
        if(action==='sold'||action==='inactive'){
          const publicId='PM-'+r.submission_id.replaceAll('-','').slice(0,12).toUpperCase();
          const {data:property,error:findError}=await db.from('properties').select('id').eq('public_id',publicId).maybeSingle();
          if(findError)throw findError;
          if(!property)throw Error('Published property listing could not be found.');
          const status=action==='sold'?outcomeLabel:'Inactive';
          const updated=await db.from('properties').update({status,is_active:false}).eq('id',property.id);
          if(updated.error)throw updated.error;
        }
        const nextStatus=action==='approve'?'approved':action==='reject'?'rejected':'approved';
        const {error:updateError}=await db.from('submissions').update({status:nextStatus,admin_notes:notes,reviewed_at:new Date().toISOString()}).eq('submission_id',r.submission_id);
        if(updateError)throw updateError;
        if(action==='approve'){
          const liveUpdate=await db.from('properties').update({approval_status:'approved',is_active:true,status:'Available',published_at:new Date().toISOString()}).eq('id',approvedPropertyId);
          if(liveUpdate.error)throw liveUpdate.error;
        }
        await log(action,'submissions',r.submission_id);modal.close();
        toast(action==='sold'?'Listing marked '+outcomeLabel+'.':action==='inactive'?'Listing marked inactive.':action==='approve'&&r._pendingPhotoCleanupFailed?'Listing published; check Unlinked Photos for pending originals.':'Review saved');
        await adminPage();
      }catch(err){$('review-error').hidden=false;$('review-error').textContent=error(err);$('review-form').querySelectorAll('button').forEach(b=>b.disabled=false);}
    };
  }
  async function publish(r){
    if((r.photo_paths||[]).length>3)throw Error('This submission has more than 3 photos. Remove extra photos from Unlinked Photos before publishing.');
    const publicId='PM-'+r.submission_id.replaceAll('-','').slice(0,12).toUpperCase();
    let {data:p,error:e}=await db.from('properties').select('id,owner_contact_id').eq('public_id',publicId).maybeSingle();if(e)throw e;
    const row={public_id:publicId,title:r.title,address:r.address||r.neighborhood,city:'Shahdadpur',type:r.category,purpose:r.submission_type,
      price:Number(r.asking_price||0),area:r.area_value,area_unit:r.area_unit,status:'Available',is_active:true,
      submission_type:r.submission_type,category:r.category,neighborhood:r.neighborhood,description:r.description,
      price_mode:r.price_mode,bedrooms:r.bedrooms,bathrooms:r.bathrooms,payment_terms:r.payment_terms||null,approval_status:'draft'};
    if(!p){const result=await db.from('properties').insert(row).select('id,owner_contact_id').single();if(result.error)throw result.error;p=result.data;}
    else{const updated=await db.from('properties').update(row).eq('id',p.id);if(updated.error)throw updated.error;}
    if(!p.owner_contact_id){
      const existingOwner=await db.from('owners_contacts').select('owner_id').eq('full_name',r.owner_name).eq('phone',r.owner_phone).limit(1).maybeSingle();
      if(existingOwner.error)throw existingOwner.error;
      let ownerId=existingOwner.data?.owner_id;
      if(!ownerId){const owner=await db.from('owners_contacts').insert({full_name:r.owner_name,phone:r.owner_phone,contact_role:['owner']}).select('owner_id').single();if(owner.error)throw owner.error;ownerId=owner.data.owner_id;}
      const linked=await db.from('properties').update({owner_contact_id:ownerId}).eq('id',p.id);
      if(linked.error)throw linked.error;p.owner_contact_id=ownerId;
    }
    const utilities=[...new Set((r.utilities||[]).filter(x=>['Electricity','Gas','Water'].includes(x)))];
    const removedFeatures=await db.from('property_features').delete().eq('property_id',p.id).in('feature_name',['Electricity','Gas','Water']);
    if(removedFeatures.error)throw removedFeatures.error;
    if(utilities.length){const inserted=await db.from('property_features').insert(utilities.map(name=>({property_id:p.id,feature_name:name,feature_value:'Available'})));if(inserted.error)throw inserted.error;}
    const pendingPaths=(r.photo_paths||[]).slice();
    for(const [i,path] of pendingPaths.entries()){
      const dest=p.id+'/'+path.split('/').pop();
      const download=await db.storage.from(cfg.pendingBucket).download(path);if(download.error)throw download.error;
      const upload=await db.storage.from(cfg.publicBucket).upload(dest,download.data,{upsert:true});if(upload.error)throw upload.error;
      const url=db.storage.from(cfg.publicBucket).getPublicUrl(dest).data.publicUrl;
      const existing=await db.from('property_images').select('image_id').eq('property_id',p.id).eq('object_path',dest).maybeSingle();if(existing.error)throw existing.error;
      if(!existing.data){const ins=await db.from('property_images').insert({property_id:p.id,submission_id:r.submission_id,object_path:dest,image_url:url,is_cover:i===0,sort_order:i});if(ins.error)throw ins.error;}
      else if(i===0){const cover=await db.from('property_images').update({is_cover:true,sort_order:0}).eq('image_id',existing.data.image_id);if(cover.error)throw cover.error;}
    }
    const linkedVerifications=await db.from('verification_records').update({property_id:p.id}).eq('submission_id',r.submission_id);if(linkedVerifications.error)throw linkedVerifications.error;
    if(pendingPaths.length){
      const clearPaths=await db.from('submissions').update({photo_paths:[]}).eq('submission_id',r.submission_id);if(clearPaths.error)throw clearPaths.error;
      r.photo_paths=[];
      const cleanup=await db.storage.from(cfg.pendingBucket).remove(pendingPaths);if(cleanup.error){r._pendingPhotoCleanupFailed=true;console.warn('Pending photo cleanup needs review:',cleanup.error);}
    }
    return p.id;
  }
  function info(page){
    const pages={
      about:{
        title:'PlotMark Ke Baare Mein',
        intro:'PlotMark Shahdadpur ke liye aik property platform hai jahan log property for sale aur property for rent ki listings dekh sakte hain. Aap yahan apni property sale ke liye list kar sakte hain ya rent par de sakte hain.',
        sections:[
          ['PlotMark Kya Hai?','PlotMark ka maqsad Shahdadpur mein property dhoondne aur apni property ki listing submit karne ka aik asaan aur munazzam zariya faraham karna hai.'],
          ['Hamara Maqsad','Hum chahte hain ke buyers, sellers, tenants aur landlords ko property se mutalliq maloomat aik jagah par mil sake aur woh apni zaroorat ke mutabiq rabta kar saken.'],
          ['PlotMark Kaam Kaise Karta Hai?','<ol><li>Property owner ya authorized person apni property ki details submit karta hai.</li><li>PlotMark ki team di gayi maloomat aur listing ka review karti hai.</li><li>Review aur approval ke baad listing app par show hoti hai.</li><li>Dilchaspi rakhne wale afraad listing dekh kar mazeed maloomat ke liye rabta kar sakte hain.</li></ol>'],
          ['Hamara Trust System','<ol><li>Contact Verified</li><li>Documents Verified</li><li>Physical Visit</li></ol>'],
          ['Hamari Commitment','Hum listings ko munazzam rakhne, ghalat ya gumrah-kun maloomat ki reports ka jaiza lene aur users ko wazeh maloomat faraham karne ki koshish karte hain. Property se mutalliq final faisla karne se pehle zaroori tasdeeq khud bhi karein.']
        ]
      },
      contact:{
        title:'PlotMark Se Rabta Karein',
        intro:'Agar aapko property sale ya rent, listing submit karne, verification, ya kisi doosre maslay ke hawale se madad chahiye to PlotMark team se rabta karein.',
        sections:[
          ['Kin Mamlaat Mein Rabta Kar Sakte Hain?','<ul><li>Property sale ya rent ki maloomat</li><li>Apni property ki listing submit karna</li><li>Listing mein correction ya update karwana</li><li>Verification se mutalliq sawalat</li><li>Ghalat ya gumrah-kun listing report karna</li><li>Technical masla, feedback ya general complaint</li></ul>'],
          ['Hamara Paigham','Aapki rai aur feedback hamare liye ahmiyat rakhta hai. Apna sawal ya masla wazeh taur par share karein taa-ke team aapki rehnumai kar sake.']
        ]
      },
      privacy:{
        title:'Privacy Policy',
        intro:'Yeh Privacy Policy batati hai ke PlotMark par property submit karte aur platform istemal karte waqt kaunsi maloomat li ja sakti hai aur usay kis maqsad ke liye istemal kiya jata hai.',
        sections:[
          ['Kaunsi Maloomat Li Ja Sakti Hai?','Platform par aapka naam aur rabta details, property ki maloomat aur location, property ki tasaveer, verification ke liye diye gaye documents aur aapki taraf se di gayi mazeed maloomat li ja sakti hain.'],
          ['Maloomat Ka Istemaal','Di gayi maloomat listing tayyar karne, submission ka review karne, zaroorat par aapse rabta karne, verification process aur platform ko behtar banane ke liye istemal ho sakti hai.'],
          ['Public Aur Private Maloomat','Approved listing mein property ki munasib details, area aur property ki tasaveer show ho sakti hain. Owner ya submitter ki zaati rabta maloomat public listing ka hissa nahi hoti.'],
          ['Documents Ki Hifazat','Verification ke liye diye gaye documents ko public listing ka hissa nahi banaya jata.'],
          ['Maloomat Ki Hifazat','PlotMark munasib ehtiyati iqdamat ke zariye di gayi maloomat ko ghair-mutaliqa rasai ya ghalat istemaal se bachane ki koshish karta hai. Internet par data transfer ya storage ki mukammal security ki guarantee nahi di ja sakti.'],
          ['Correction Ya Deletion Ki Darkhwast','Aap apni di hui maloomat mein correction ya deletion ki darkhwast PlotMark team ko bhej sakte hain. Darkhwast ka jaiza le kar munasib karwai ki jayegi; kuch records zaroori operational ya qanooni wajah se mehfooz rakhne par sakte hain.'],
          ['Device Storage Aur Offline Access','PlotMark saved properties, app install preferences aur offline access ke liye public listing details aur property photos aapke browser ya device par locally store kar sakta hai. Yeh local public data PlotMark ko aapki personal activity ke taur par upload nahi hota. Aap browser ya app storage clear kar ke isay remove kar sakte hain.'],
          ['Policy Mein Tabdeeli','PlotMark zaroorat ke mutabiq is policy ko update kar sakta hai. Nayi policy isi page par publish ki jayegi.'],
          ['Aakhri Tareekh-e-Tajdeed','30 December 2026']
        ]
      },
      terms:{
        title:'Terms & Conditions',
        intro:'PlotMark istemal karne, property listing submit karne ya kisi listing se rabta karne se pehle in sharaait ko parh lein.',
        sections:[
          ['Platform Ka Maqsad','PlotMark Shahdadpur mein property for sale aur property for rent ki listings dekhne aur submit karne ka zariya hai.'],
          ['Listing Submit Karne Ki Sharaait','Submitter ko property ki durust, mukammal aur taza maloomat deni chahiye. Aisi property submit na karein jiske liye aap authorized na hon. Ghalat, na-mukammal ya gumrah-kun maloomat par mabni listing ko review ke dauran roka ya reject kiya ja sakta hai.'],
          ['Review Aur Publication','Har submission review ke marhalay se guzarti hai. PlotMark listing ko approve aur publish, reject, inactive ya zaroorat par remove kar sakta hai. Listing submit karne se uski publication ki guarantee nahi hoti.'],
          ['Verification Indicators','Contact Verified, Documents Verified aur Physical Visit ke indicators sirf unhi checks ko zahir karte hain jo PlotMark ne mukammal kiye hon. Yeh kisi property ki qanooni haisiyat, ownership, title, condition ya transaction ki mukammal guarantee nahi hain.'],
          ['Buyers, Sellers, Tenants Aur Landlords Ki Zimmedari','Har user ko doosri party ki identity, authority, property documents, ownership, condition, availability aur tamam zaroori details apni tasalli ke mutabiq verify karni chahiye. Kisi bhi agreement ya payment se pehle munasib ehtiyat karein.'],
          ['Listing Ki Taza Maloomat','Property owner ya submitter ko property ke sold, leased, unavailable ya kisi bhi relevant status change ki ittila PlotMark ko deni chahiye. Purani ya ghalat maloomat report ki ja sakti hai.'],
          ['Ghair-Munasib Istemaal','Fraud, spam, fake listings, kisi doosre ki zaati maloomat ka ghair-mujaz istemaal, ya platform ko nuqsan pohanchane wali activity ki ijazat nahi.'],
          ['Deals Aur Transactions','Property ke mutalliq final inspection, negotiation, agreement, payment aur transaction ka faisla mutaliqa parties ki zimmedari hai. Kisi bhi deal ko final karne se pehle tamam zaroori tasdeeq aur qanooni mashwara hasil karein.'],
          ['Sharaait Mein Tabdeeli','PlotMark waqtan-fawaqtan in sharaait ko update kar sakta hai. Updated sharaait isi page par publish ki jayengi.']
        ]
      }
    };
    const data=pages[page];if(!data)return;
    const sectionHtml=data.sections.map(([heading,body])=>'<section class="info-section"><h2>'+heading+'</h2><div class="info-copy">'+(body.startsWith('<')?body:esc(body))+'</div></section>').join('');
    let contactDetails='';
    if(page==='contact'){
      const phone=String(settings.contact_phone||'').trim(),email=String(settings.contact_email||'').trim(),wa=String(settings.whatsapp_number||'').replace(/\\D/g,'');
      const message=encodeURIComponent('Assalam-o-Alaikum!\n\nMain PlotMark ke zariye aap se rabta kar raha/rahi hoon. Mujhe property ke hawale se maloomat chahiye.\n\nBarah-e-karam meri rehnumai farmayein.\n\nShukriya!');
      contactDetails='<section class="info-section"><h2>Contact Details</h2><div class="contact-panel">'+(wa?'<a class="primary info-contact-btn" href="https://wa.me/'+esc(wa)+'?text='+message+'" target="_blank" rel="noopener">WhatsApp Par Rabta Karein</a>':'')+(phone?'<p><strong>Phone:</strong> <a href="tel:'+esc(phone)+'">'+esc(phone)+'</a></p>':'')+(email?'<p><strong>Email:</strong> <a href="mailto:'+esc(email)+'">'+esc(email)+'</a></p>':'')+(!wa&&!phone&&!email?'<p class="subtle">Contact details filhal dastiyab nahi hain.</p>':'')+'</div></section>';
    }
    app.innerHTML=header()+'<main class="container collection info-page"><a class="back-home" href="#home">← Home</a><div class="info-intro"><div class="eyebrow">PlotMark · Shahdadpur</div><h1 class="section-title">'+data.title+'</h1><p class="subtle">'+esc(data.intro)+'</p></div>'+adBlock()+sectionHtml+contactDetails+'</main>'+footer();
    bindHeader();applyLanguage();
  }
  async function route(){
    const seq=++routeSeq;const hash=location.hash.slice(1)||'home';
    if(modal.open)modal.close();
    if(window.PLOTMARK_ADMIN_PAGE){await adminRoute();return;}
    // The public app does not expose an Admin Panel route.
    if(['about','contact','privacy','terms'].includes(hash)){await Promise.all([loadSettings().catch(()=>{}),loadSponsored().catch(()=>{})]);info(hash);maybeShowInstallPrompt();return;}
    if(hash==='sale')filter.type='For sale';else if(hash==='rent')filter.type='For rent';else if(hash==='home'||hash==='sell')filter.type='All properties';
    if(hash.startsWith('property/')){
      await Promise.all([
        loadListings().catch(()=>{if(!restorePublicCatalogue())listings=[];}),
        loadSettings().catch(()=>{}),
        loadSponsored().catch(()=>{sponsored=null;})
      ]);
      if(seq===routeSeq){detail(decodeURIComponent(hash.slice(9)));maybeShowInstallPrompt();}return;
    }
    renderHome();applyLanguage();
    if(hash==='sell')postForm();
    try{await loadSettings().catch(()=>{});if(seq===routeSeq)maybeShowInstallPrompt();await loadSponsored().catch(()=>{});await loadListings();if(seq===routeSeq){renderHome();applyLanguage();}}
    catch(e){
      if(seq!==routeSeq)return;
      if(restorePublicCatalogue()){
        renderHome();applyLanguage();
        $('results').insertAdjacentHTML('afterbegin',offlineCatalogueNotice());
      }else{
        try{
          const snapshot=await fetch('./catalogue.json').then(r=>r.json());
          listings=Array.isArray(snapshot)?snapshot:[];
          renderHome();applyLanguage();
          if(listings.length)$('results').insertAdjacentHTML('afterbegin','<div class="notice">Live catalogue is unavailable. Showing the static published catalogue.</div>');
          else $('results').innerHTML='<div class="notice error">Live property listings could not be loaded. Please check your connection and try again.</div>';
        }catch{$('results').innerHTML='<div class="notice error">Marketplace data could not be loaded. Please check your connection and try again.</div>';}
      }
    }
  }
  function maybeShowInstallPrompt(){
    if(installPromptShown||window.PLOTMARK_ADMIN_PAGE||settings.install_prompt_enabled===false||modal.open)return;
    if(localStorage.getItem('pm-installed')==='yes'||window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true)return;
    const snooze=Number(localStorage.getItem('pm-install-snooze-until')||0);if(Date.now()<snooze)return;
    const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
    if(!deferredInstallPrompt&&!ios)return;
    installPromptShown=true;
    const banner=document.createElement('section');
    banner.className='install-banner';
    banner.setAttribute('role','region');
    banner.setAttribute('aria-label','Install PlotMark');
    banner.innerHTML='<div><strong>Install PlotMark</strong><p>'+(ios?'Add PlotMark to your Home Screen for quick access.':'Install PlotMark for faster access and a full-screen app experience.')+'</p></div><div class="install-banner-actions"><button type="button" class="primary" id="install-now">'+(deferredInstallPrompt?'Install':'Install steps')+'</button><button type="button" class="secondary" id="install-later">Not now</button></div>';
    const headerElement=app.querySelector('header');
    if(headerElement)headerElement.insertAdjacentElement('afterend',banner);else app.prepend(banner);
    const closeBanner=()=>{banner.remove();};
    $('install-later').onclick=()=>{localStorage.setItem('pm-install-snooze-until',String(Date.now()+7*24*60*60*1000));closeBanner();};
    $('install-now').onclick=async()=>{
      if(deferredInstallPrompt){
        const promptEvent=deferredInstallPrompt;deferredInstallPrompt=null;
        promptEvent.prompt();const choice=await promptEvent.userChoice;
        if(choice?.outcome==='accepted')localStorage.setItem('pm-installed','yes');
        else localStorage.setItem('pm-install-snooze-until',String(Date.now()+7*24*60*60*1000));
        closeBanner();
      }else{
        openModal('Install PlotMark','<p class="subtle">In Safari, tap Share → Add to Home Screen → Add.</p><div class="formactions"><button class="primary" id="install-steps-done">Got it</button></div>');
        $('install-steps-done').onclick=()=>modal.close();
      }
    };
  }
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredInstallPrompt=e;if(!installPromptShown)setTimeout(maybeShowInstallPrompt,450);});
  window.addEventListener('appinstalled',()=>{localStorage.setItem('pm-installed','yes');deferredInstallPrompt=null;app.querySelector('.install-banner')?.remove();if(modal.open)modal.close();});
  db.auth.onAuthStateChange((event)=>{
    if(event==='PASSWORD_RECOVERY'||(recoveryMode&&event==='SIGNED_IN')){
      recoveryMode=true;setTimeout(passwordRecovery,0);
    }
  });
  if(recoveryMode){
    db.auth.getSession().then(({data})=>{
      if(data?.session)setTimeout(passwordRecovery,0);
    }).catch(()=>{});
  }
  window.addEventListener('focus',async()=>{
    if(window.PLOTMARK_ADMIN_PAGE)return;
    const before=JSON.stringify(settings.commission_policy||{});
    await loadSettings().catch(()=>{});
    const after=JSON.stringify(settings.commission_policy||{});
    if(before!==after&&!modal.open&&['','home','sale','rent'].includes(location.hash.slice(1)))renderHome();
  });
  window.addEventListener('hashchange',route);
  if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
  route();
})();

