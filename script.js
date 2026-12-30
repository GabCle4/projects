"use strict";
const $ = id => document.getElementById(id);
const places = [
["port","נמל תל אביב","Tel Aviv Port","הנמל","food",32.0965,34.7733,"דק עץ רחב מול הים מחבר בין בתי קפה ומסעדות.",true],
["sarona","שרונה מרקט","Sarona Market","שרונה","food",32.0715,34.7868,"שוק אוכל מקורה עם דוכנים שמציעים טעמים מכל העולם.",true],
["carmel","שוק הכרמל","Carmel Market","שוק הכרמל","food",32.0687,34.7690,"בין דוכני הפירות והתבלינים תמצאו גם מאפי רחוב טריים.",true],
["levinsky","שוק לוינסקי","Levinsky Market","לוינסקי","food",32.0602,34.7726,"מסלול טעימות בין מעדניות, חנויות תבלינים ודוכני משקאות.",true],
["metzitzim","חוף מציצים","Metzitzim Beach","מציצים","beach",32.0936,34.7710,"חוף חולי סמוך לנמל שמתאים לבניית ארמונות בחול.",true],
["gordon","חוף גורדון","Gordon Beach","גורדון","beach",32.0828,34.7675,"חוף תוסס ליד המרינה עם מגרשי כדורעף חופים.",true],
["frishman","חוף פרישמן","Frishman Beach","פרישמן","beach",32.0803,34.7669,"רצועת חול במרכז העיר לעצירה נעימה מול הגלים.",true],
["jerusalem","חוף ירושלים","Jerusalem Beach","ירושלים","beach",32.0739,34.7642,"מקום נעים לפיקניק בשקיעה ליד הטיילת.",true],
["art","מוזיאון תל אביב לאמנות","Tel Aviv Museum of Art","מוזיאון תל אביב","culture",32.0773,34.7869,"גלריות לאמנות ישראלית ובינלאומית בתוך מבנים מרשימים.",true],
["habima","תיאטרון הבימה","Habima Theatre","הבימה","culture",32.0725,34.7793,"התיאטרון הלאומי משקיף על כיכר עם גן שקוע.",null],
["eretz","מוזיאון ארץ ישראל","Eretz Israel Museum","ארץ ישראל","culture",32.1028,34.7956,"ביתנים ועתיקות מספרים על חיי היום־יום בארץ לאורך הדורות.",true],
["clock","מגדל השעון ביפו","Jaffa Clock Tower","מגדל השעון","culture",32.0556,34.7566,"מגדל אבן מהתקופה העות׳מאנית ליד סמטאות שוק הפשפשים.",true]
].map(([placeId,name,en,short,category,lat,lng,description,kids]) =>
 ({placeId,name,en,short,category,position:{lat,lng},description,children:kids?"מתאים לילדים בליווי מבוגר":"ההתאמה לילדים תלויה בהצגה"}));

const dialog=document.querySelector("dialog");
const storageWarning="לא ניתן לשמור מפתחות. כדאי לנסות חלון רגיל במקום חלון פרטי ולאפשר שמירה בדפדפן.";
let keys={};
try { keys=JSON.parse(localStorage.getItem("tlv.keys")) || {}; }
catch { $("error").textContent=storageWarning; }
const first=!keys.map && !keys.chat;
function setup(field,message){
  if(!dialog.open){
    $("mapsKey").value=keys.map || "";
    $("chatKey").value=keys.chat || "";
    $("close").hidden=first;
    dialog.showModal();
  }
  if(field) $(field+"Error").textContent=message;
}
dialog.oncancel=e=>{if(first)e.preventDefault()};
$("close").onclick=()=>dialog.close();
$("change").onclick=()=>setup();
$("keys").onsubmit=e=>{
  e.preventDefault();
  const map=$("mapsKey").value.replace(/\s/g,"");
  const chat=$("chatKey").value.replace(/\s/g,"");
  if(!map&&!chat){$("error").textContent="הדביקו לפחות מפתח אחד.";return}
  try { localStorage.setItem("tlv.keys",JSON.stringify({map,chat})); }
  catch { $("error").textContent=storageWarning;return }
  location.reload();
};

const categories={all:"הכול",food:"אוכל",beach:"חופים",culture:"תרבות"};
let filter="all",selected=null,map,info;
const markers=new Map();
const visible=p=>filter==="all"||p.category===filter;
function render(){
  document.querySelectorAll("nav button").forEach(b=>b.setAttribute("aria-pressed",b.className===filter));
  $("list").replaceChildren();
  for(const p of places){
    const marker=markers.get(p);
    if(marker){
      marker.map=visible(p)?map:null;
      marker.zIndex=p===selected?100:1;
      marker.labelNode.classList.toggle("selected",p===selected);
    }
    if(!visible(p))continue;
    const row=document.createElement("button");
    row.className="place "+p.category+(p===selected?" selected":"");
    row.setAttribute("aria-pressed",p===selected);
    row.innerHTML="<span>"+p.name+"<bdi dir='ltr'>"+p.en+"</bdi></span>";
    row.onclick=()=>choose(p);
    $("list").append(row);
  }
}
for(const [id,label] of Object.entries(categories)){
  const b=document.createElement("button");
  b.className=id;b.textContent=label;
  b.onclick=()=>{
    filter=id;
    if(selected&&!visible(selected)){selected=null;info?.close()}
    render();$("list").scrollTop=0;
    if(map)overview();
  };
  document.querySelector("nav").append(b);
}
function choose(p){
  selected=p;
  if(!visible(p))filter="all";
  render();
  const list=$("list"),row=list.querySelector(".selected");
  list.scrollTop+=row.getBoundingClientRect().top-list.getBoundingClientRect().top-list.clientHeight/2+30;
  if(!map)return;
  map.setZoom(16);map.panTo(p.position);
  info.setContent("<div dir='rtl'><strong>"+p.name+"</strong><p>"+p.description+"</p>"+p.children+"</div>");
  info.open({map,anchor:markers.get(p),shouldFocus:false});
}
function overview(){
  const bounds=new google.maps.LatLngBounds();
  places.filter(visible).forEach(p=>bounds.extend(p.position));
  map.fitBounds(bounds,{top:48,bottom:36,left:56,right:56});
}
const offline="אין חיבור לאינטרנט. בדקו את החיבור ונסו שוב.";
function mapMessage(msg){$("mapStatus").hidden=false;$("mapStatus").textContent=msg}
window.gm_authFailure=()=>{
  mapMessage("מפתח המפה נדחה.");
  setup("map","מפתח המפה נדחה. בדקו את המפתח ואת הרשאותיו.");
};
window.initMap=()=>{
  map=new google.maps.Map($("map"),{center:{lat:32.08,lng:34.78},zoom:13,mapId:"DEMO_MAP_ID",streetViewControl:false,mapTypeControl:false});
  info=new google.maps.InfoWindow({maxWidth:260});
  for(const p of places){
    const pin=document.createElement("div");
    pin.className="pin "+p.category;pin.textContent=p.short;
    const marker=new google.maps.marker.AdvancedMarkerElement({position:p.position,title:p.name,content:pin});
    marker.addListener("click",()=>choose(p));
    marker.labelNode=pin;
    markers.set(p,marker);
  }
  $("mapStatus").hidden=true;
  if(selected)choose(selected);else{render();overview()}
};
function loadMap(){
  const s=document.createElement("script");
  s.src="https://maps.googleapis.com/maps/api/js?"+new URLSearchParams({key:keys.map,language:"he",region:"IL",libraries:"marker",loading:"async",callback:"initMap"});
  s.onerror=()=>mapMessage(navigator.onLine?"טעינת המפה נכשלה. בדקו את החיבור ורעננו את העמוד.":offline);
  document.head.append(s);
}

const conversation=[];
function extract(raw){
  for(const match of raw.matchAll(/\{(?:[^{}"]|"(?:\\.|[^"\\])*")*\}/g)){
    let data;
    try{data=JSON.parse(match[0])}catch{continue}
    const place=places.find(p=>p.placeId===data.placeId);
    if(place&&typeof data.answer==="string"&&data.answer.trim())return {place,answer:data.answer.trim()};
  }
  throw new Error("המדריך לא בחר מקום מהרשימה. נסו לנסח את השאלה אחרת.");
}
async function ask(turn){
  const body=JSON.stringify({
    systemInstruction:{parts:[{text:'בחר מקום אחד בלבד מהרשימה לפי השיחה. החזר רק JSON במבנה {"placeId":"id","answer":"תשובה קצרה בעברית עם שם המקום והסיבה לבחירה"}. '+JSON.stringify(places)}]},
    contents:[...conversation,turn],
    generationConfig:{responseMimeType:"application/json"}
  });
  for(const model of ["gemini-3.8-flash","gemini-3.5-flash-lite"]){
    let response;
    try{
      response=await fetch("https://generativelanguage.googleapis.com/v1beta/models/"+model+":generateContent",{
        method:"POST",headers:{"Content-Type":"application/json","x-goog-api-key":keys.chat},body
      });
    }catch{throw new Error(navigator.onLine?"לא ניתן להתחבר למדריך. בדקו את החיבור לאינטרנט ונסו שוב.":offline)}
    if([429,503].includes(response.status))continue;
    const data=await response.json().catch(()=>({}));
    if([401,403].includes(response.status)||(response.status===400&&JSON.stringify(data).includes("API_KEY_INVALID"))){
      setup("chat","מפתח הצ'אט נדחה. בדקו את המפתח ואת הרשאותיו.");
      throw new Error("מפתח הצ'אט נדחה. החליפו אותו כדי להמשיך.");
    }
    if(!response.ok)throw new Error("המדריך אינו זמין כרגע (שגיאה "+response.status+"). נסו שוב מאוחר יותר.");
    return extract(data.candidates?.[0]?.content?.parts?.map(part=>part.text).join("")||"");
  }
  throw new Error("השירות עמוס או שהמכסה נגמרה. נסו שוב מאוחר יותר.");
}
$("chat").onsubmit=async e=>{
  e.preventDefault();
  const question=$("question"),button=$("chat").querySelector("button");
  const text=question.value.trim();
  if(!text||button.disabled||!keys.chat)return;
  const turn={role:"user",parts:[{text}]};
  button.disabled=true;question.readOnly=true;
  $("answer").textContent="מחפש מקום שיתאים לכם…";
  try{
    if(!navigator.onLine)throw new Error(offline);
    const {place,answer}=await ask(turn);
    conversation.push(turn,{role:"model",parts:[{text:JSON.stringify({placeId:place.placeId,answer})}]});
    $("answer").textContent=answer;
    question.value="";
    choose(place);
  }catch(err){$("answer").textContent=err.message}
  finally{button.disabled=false;question.readOnly=false}
};
render();
if(first)setup();
if(keys.map)loadMap();else mapMessage("חסר מפתח למפה. הוסיפו אותו דרך החלפת מפתחות.");
if(!keys.chat){
  $("answer").textContent="חסר מפתח לצ'אט. הוסיפו אותו דרך החלפת מפתחות.";
  $("chat").querySelectorAll("input,button").forEach(el=>el.disabled=true);
}

