/* UNKNOWN — anonymous journey platform prototype
   Demo interactions only. No live accounts, matching, bookings or payments. */
const people = [
  {id:"u1",name:"Moon Wanderer",avatar:"🌙",tone:"#e7e0ff",level:"Regular · 8 journeys",count:8,story:"I am learning to enjoy the quiet parts of life.",tags:["Conversation","Life & ideas"],filter:["conversation","ideas"]},
  {id:"u2",name:"Quiet Gardener",avatar:"🪴",tone:"#dff2e8",level:"Newcomer · 2 journeys",count:2,story:"Growing slowly, asking questions, and starting again.",tags:["Coffee","Slow walks"],filter:["coffee","conversation"]},
  {id:"u3",name:"Orbit Seeker",avatar:"🪐",tone:"#ffe4dc",level:"Trusted · 21 journeys",count:21,story:"Collecting different points of view, not things.",tags:["Ideas","Learning"],filter:["ideas","conversation"]},
  {id:"u4",name:"Curious Fox",avatar:"🦊",tone:"#ffebd2",level:"Preferred · 34 journeys",count:34,story:"New streets, old songs, and conversations that wander.",tags:["Coffee","City walks"],filter:["coffee"]},
  {id:"u5",name:"Blue Hour",avatar:"🌊",tone:"#dceeff",level:"Regular · 11 journeys",count:11,story:"Somewhere between a big dream and a small beginning.",tags:["Conversation","Dreams"],filter:["conversation","ideas"]},
  {id:"u6",name:"Paper Plane",avatar:"🪽",tone:"#f5e5f4",level:"Newcomer · 1 journey",count:1,story:"I want to hear how other people see the world.",tags:["Learning","New ideas"],filter:["ideas"]}
];
const sampleEntries = [
  {avatar:"🌙",name:"Moon Wanderer",number:12,when:"A little while ago",story:"Today I met someone who reminded me that life doesn't always need a plan. Sometimes we just need someone to listen.",duration:"60-minute journey"},
  {avatar:"🪴",name:"Quiet Gardener",number:7,when:"Yesterday",story:"A simple coffee turned into a conversation about beginnings. I left with a lighter mind and a new question to think about.",duration:"30-minute journey"},
  {avatar:"🪐",name:"Orbit Seeker",number:21,when:"Earlier this week",story:"We started with books and somehow ended up talking about what makes a good life. I hope I keep asking better questions.",duration:"90-minute journey"}
];
let selectedPerson = null;
let activeFilter = "all";
const byId = id => document.getElementById(id);
const safeText = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
function showToast(message){const node=byId("toast");node.textContent=message;node.classList.add("show");window.setTimeout(()=>node.classList.remove("show"),2600);}
function renderPeople(){
  const visible = people.filter(person => activeFilter==="all" || person.filter.includes(activeFilter));
  byId("peopleGrid").innerHTML = visible.map(person => `
    <article class="person-card">
      <div class="person-top">
        <div class="person-avatar" style="background:${person.tone}" aria-hidden="true">${person.avatar}</div>
        <div><div class="person-name">${person.name}</div><span class="person-level">${person.level}</span></div>
        <span class="availability" title="Sample availability"></span>
      </div>
      <p class="person-story">“${person.story}”</p>
      <div class="person-tags">${person.tags.map(tag=>`<span>${tag}</span>`).join("")}</div>
      <div class="person-bottom"><span class="journey-count"><b>${person.count}</b> completed journeys</span><button class="book-button" data-book="${person.id}">Request journey ↗</button></div>
    </article>`).join("");
}
function renderJournal(){
  let entries = [...sampleEntries];
  try{
    const saved = JSON.parse(localStorage.getItem("unknown-demo-journal") || "[]");
    if(Array.isArray(saved)) entries = [...saved,...entries];
  }catch(error){console.warn("Could not read demo journal",error);}
  byId("journalFeed").innerHTML = entries.map(entry => `
    <article class="journal-entry">
      <div class="entry-top"><div class="entry-avatar" aria-hidden="true">${safeText(entry.avatar)}</div><div><div class="entry-author">${safeText(entry.name)}</div><span class="entry-date">${safeText(entry.when)}</span></div><span class="entry-number">JOURNEY #${safeText(entry.number)}</span></div>
      <p class="entry-story">“${safeText(entry.story)}”</p>
      <div class="entry-footer"><span>${safeText(entry.duration)}</span><span>Published by author</span></div>
    </article>`).join("");
}
document.querySelectorAll("[data-filter]").forEach(button=>button.addEventListener("click",()=>{
  activeFilter=button.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(item=>item.classList.toggle("active",item===button));
  renderPeople();
}));
byId("peopleGrid").addEventListener("click",event=>{
  const button=event.target.closest("[data-book]");
  if(!button)return;
  selectedPerson=people.find(person=>person.id===button.dataset.book);
  if(!selectedPerson)return;
  byId("bookingAvatar").textContent=selectedPerson.avatar;
  byId("bookingTitle").textContent="Meet "+selectedPerson.name;
  byId("bookingDescription").textContent="“"+selectedPerson.story+"” This is a sample profile. Your request will not be sent to a real person.";
  byId("bookingStatus").textContent="";
  byId("journeyMessage").value="";
  byId("bookingDialog").showModal();
});
byId("sendBooking").addEventListener("click",()=>{
  if(!selectedPerson)return;
  byId("bookingStatus").textContent="Demo request created locally. No person has been contacted and no booking exists.";
  showToast("Demo request only — no booking was sent.");
});
byId("menuToggle").addEventListener("click",()=>byId("mainNav").classList.toggle("open"));
byId("mainNav").addEventListener("click",event=>{if(event.target.closest("a"))byId("mainNav").classList.remove("open");});
byId("journalText").addEventListener("input",()=>{
  byId("characterCount").textContent=byId("journalText").value.length+" / 500";
});
byId("publishJournal").addEventListener("click",()=>{
  const story=byId("journalText").value.trim();
  if(story.length<12){byId("journalStatus").textContent="Write a little more before publishing.";return;}
  if(/(?:\+?\d[\d\s-]{8,}\d|\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b)/i.test(story)){
    byId("journalStatus").textContent="Please remove phone numbers or email addresses before publishing.";
    return;
  }
  const entry={avatar:byId("journalAvatar").value,name:"Anonymous journal",number:"NEW",when:"Just now · Demo entry",story,duration:"Personal reflection"};
  try{
    const existing=JSON.parse(localStorage.getItem("unknown-demo-journal")||"[]");
    const safeEntries=Array.isArray(existing)?existing:[];
    safeEntries.unshift(entry);
    localStorage.setItem("unknown-demo-journal",JSON.stringify(safeEntries.slice(0,20)));
    byId("journalText").value="";
    byId("characterCount").textContent="0 / 500";
    byId("journalStatus").textContent="Your demo entry is now visible in this browser's journal.";
    renderJournal();
    showToast("Journal entry published in this demo.");
  }catch(error){byId("journalStatus").textContent="This browser could not save the demo entry.";}
});
renderPeople();
renderJournal();