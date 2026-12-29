const tutors = [
 {id:1,name:"Ada Okafor",subject:"Mathematics",location:"Lagos",format:"Both",rate:4500,experience:"6 years' experience",bio:"Supports university students with calculus, algebra and statistics. Patient, structured teaching approach.",verified:true},
 {id:2,name:"Daniel Adebayo",subject:"Physics",location:"Ibadan",format:"Online",rate:3500,experience:"4 years' experience",bio:"Helps learners build strong foundations in mechanics, electricity and university-level physics.",verified:true},
 {id:3,name:"Mariam Yusuf",subject:"Programming",location:"Abuja",format:"Both",rate:6000,experience:"5 years' experience",bio:"Teaches Python and web development through practical, beginner-friendly projects.",verified:false}
];
const grid=document.querySelector("#tutorGrid"), subject=document.querySelector("#subjectFilter"), format=document.querySelector("#formatFilter"), price=document.querySelector("#priceFilter"), search=document.querySelector("#searchInput");
let selectedTutor=null;
function money(n){return "₦"+Number(n).toLocaleString("en-NG")}
function render(){
 const q=search.value.trim().toLowerCase();
 const list=tutors.filter(t=>(!subject.value||t.subject===subject.value)&&(!format.value||t.format===format.value||t.format==="Both")&&t.rate<=Number(price.value)&&(!q||`${t.name} ${t.location} ${t.subject}`.toLowerCase().includes(q)));
 document.querySelector("#resultCount").textContent=`${list.length} tutor${list.length===1?"":"s"}`;
 grid.innerHTML=list.map(t=>`<article class="tutor-card"><div class="card-head"><div class="avatar">${t.name.split(" ").map(x=>x[0]).join("").slice(0,2)}</div><div><h3>${t.name}</h3><p>${t.location} · ${t.experience}</p></div>${t.verified?'<span class="verified">✓ Verified</span>':'<span class="verified" style="background:#fff5df;color:#956b1e">Review pending</span>'}</div><div class="subject">${t.subject}</div><p class="bio">${t.bio}</p><div class="card-bottom"><div class="rate">${money(t.rate)} <small>/ hour</small></div><button class="btn btn-gold" data-book="${t.id}">View & book</button></div></article>`).join("")||'<p class="muted">No tutors match these filters. Try changing your search.</p>';
 grid.querySelectorAll("[data-book]").forEach(b=>b.addEventListener("click",()=>openBooking(Number(b.dataset.book))));
}
function toast(msg){const el=document.querySelector("#toast");el.textContent=msg;el.classList.add("show");setTimeout(()=>el.classList.remove("show"),3000)}
function openBooking(id){selectedTutor=tutors.find(t=>t.id===id);document.querySelector("#bookingTitle").textContent=`Request ${selectedTutor.subject} lessons`;document.querySelector("#bookingTutor").textContent=`${selectedTutor.name} · ${money(selectedTutor.rate)} per hour`;document.querySelector("#bookingDialog").showModal()}
[subject,format,price,search].forEach(el=>el.addEventListener("input",render));
document.querySelector("#bookingForm").addEventListener("submit",e=>{e.preventDefault();document.querySelector("#bookingDialog").close();toast("Demo request recorded locally. No tutor was contacted.");e.target.reset()});
function showTutorForm(){document.querySelector("#tutorDialog").showModal()}
document.querySelector("#openTutorForm").addEventListener("click",showTutorForm);
document.querySelector("#roleButton").addEventListener("click",showTutorForm);
document.querySelector("#tutorForm").addEventListener("submit",e=>{e.preventDefault();const d=Object.fromEntries(new FormData(e.target));const t={id:Date.now(),name:d.name,subject:d.subject,location:d.location||"Location not supplied",format:d.format,rate:Number(d.rate),experience:"New profile",bio:d.bio,verified:false};tutors.push(t);document.querySelector("#tutorDialog").close();e.target.reset();render();toast("Demo profile saved in this browser. It is not verified or published.")});
render();
