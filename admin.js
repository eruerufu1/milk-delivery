// Tenali Fresh Milk Delivery admin dashboard
const SUPABASE_URL = "https://psggjilnewuazegmowol.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_n-D1E4fsXMkp4HkotwVheQ_X1Mtgzhg";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = id => document.getElementById(id);
let session = null;
const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
const status = message => $("adminStatus").textContent = message;
function showDashboard(show){$("loginPanel").classList.toggle("admin-hidden",show);$("dashboard").classList.toggle("admin-hidden",!show);$("refreshBtn").classList.toggle("admin-hidden",!show);if(show)ensureGoogleAdsPanel();}
function ensureGoogleAdsPanel(){
 if($("googleAdsCheckPanel")) return;
 const panel=document.createElement("section");
 panel.id="googleAdsCheckPanel";
 panel.className="admin-card";
 panel.style.marginTop="18px";
 panel.innerHTML='<h2>Google Ads connection</h2><p class="admin-muted">Read-only check of the connected Google Ads account. This will not create or change campaigns.</p><button id="googleAdsCheckBtn" class="primary-button">Check Google Ads account</button><p id="googleAdsResult" class="admin-muted" aria-live="polite">Not checked yet.</p>';
 $("dashboard").insertBefore(panel,$("dashboard").querySelector(".admin-grid"));
 $("googleAdsCheckBtn").addEventListener("click",checkGoogleAdsAccount);
}
async function checkGoogleAdsAccount(){
 const button=$("googleAdsCheckBtn"), output=$("googleAdsResult");
 button.disabled=true;output.textContent="Checking secure connection…";
 try{
  const {data:{session:currentSession},error:sessionError}=await db.auth.getSession();
  if(sessionError)throw sessionError;
  if(!currentSession?.access_token)throw new Error("Admin session expired. Please log in again.");
  const {data,error}=await db.functions.invoke("google-ads-account-check",{
   body:{},
   headers:{Authorization:"Bearer "+currentSession.access_token}
  });
  if(error){
   let detail=error.message||"Account check request failed.";
   try{if(error.context){const body=await error.context.json();detail=body.error||body.message||detail;}}catch{}
   throw new Error(detail);
  }
  if(!data?.ok)throw new Error(data?.error||"Google Ads account check failed.");
  const a=data.customer||{};
  output.innerHTML="<strong>Connected successfully</strong><br>Account: "+esc(a.descriptiveName||a.descriptive_name||"Google Ads account")+"<br>Customer ID: "+esc(data.customer_id||a.id||"490-658-2072")+"<br>Currency: "+esc(a.currencyCode||a.currency_code||"—")+"<br>Time zone: "+esc(a.timeZone||a.time_zone||"—")+"<br>Status: "+esc(a.status||"—")+"<br><span class='admin-muted'>Read-only verification. No campaign was created or changed.</span>";
 }catch(e){output.textContent="Account check failed: "+e.message;}
 finally{button.disabled=false;}
}

async function verifyAdmin(){
 const {data,error}=await db.rpc("is_admin");
 if(error) throw error;
 const allowed = data === true || (Array.isArray(data) && data[0] === true);
 if(!allowed) throw new Error("This email is signed in but is not listed as an authorized admin.");
 return true;
}
$("sendAdminOtp").addEventListener("click",async()=>{
 const email=$("adminEmail").value.trim();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){status("Enter a valid admin email.");return;}
 $("sendAdminOtp").disabled=true;status("Sending OTP…");
 try{const {error}=await db.auth.signInWithOtp({email,options:{shouldCreateUser:false}});if(error)throw error;status("OTP sent. Check the admin email inbox and spam folder.");}
 catch(e){status("Could not send OTP: "+e.message);}finally{$("sendAdminOtp").disabled=false;}
});
$("verifyAdminOtp").addEventListener("click",async()=>{
 const email=$("adminEmail").value.trim(),token=$("adminOtp").value.trim();
 if(!/^\d{6}$/.test(token)){status("Enter the six-digit OTP.");return;}
 $("verifyAdminOtp").disabled=true;status("Verifying account permissions…");
 try{const {data,error}=await db.auth.verifyOtp({email,token,type:"email"});if(error)throw error;session=data.session;await verifyAdmin();$("adminIdentity").textContent="Signed in: "+session.user.email;showDashboard(true);status("Admin access verified.");await loadAll();}
 catch(e){await db.auth.signOut();session=null;showDashboard(false);status("Admin access denied: "+e.message);}
 finally{$("verifyAdminOtp").disabled=false;}
});
async function tableRows(rows,headers,renderRow){if(!rows.length)return "<p class='admin-muted'>No records found.</p>";return '<table class="admin-table"><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join("")+'</tr></thead><tbody>'+rows.map(renderRow).join("")+'</tbody></table>';}
async function loadAll(){
 status("Loading admin data…");
 try{
  const [orders,tx,profiles,wallets]=await Promise.all([
   db.from("orders").select("*").order("created_at",{ascending:false}).limit(100),
   db.from("wallet_transactions").select("*").eq("transaction_type","recharge").eq("status","pending").order("created_at",{ascending:true}).limit(100),
   db.from("profiles").select("*").order("created_at",{ascending:false}).limit(200),
   db.from("wallets").select("*").limit(200)
  ]);
  for(const r of [orders,tx,profiles,wallets])if(r.error)throw r.error;
  $("ordersBox").innerHTML=await tableRows(orders.data,["Order","Customer ID","Amount","Status","Update"],r=>'<tr><td>'+esc(r.id)+'</td><td>'+esc(r.user_id)+'</td><td>₹'+esc(r.total_amount)+'</td><td>'+esc(r.status)+'</td><td><div class="admin-actions"><select id="st-'+esc(r.id)+'"><option value="order_taken">Order Taken</option><option value="processed">Processed</option><option value="delivered">Delivered</option><option value="cancelled">Cancelled</option></select><button data-order="'+esc(r.id)+'">Save</button></div></td></tr>');
  $("rechargesBox").innerHTML=await tableRows(tx.data,["Request","Customer","Amount","UPI reference","Decision"],r=>'<tr><td>'+esc(r.id)+'</td><td>'+esc(r.user_id)+'</td><td>₹'+esc(r.amount)+'</td><td>'+esc(r.upi_reference)+'</td><td><div class="admin-actions"><button data-approve="'+esc(r.id)+'">Approve</button><button data-reject="'+esc(r.id)+'">Reject</button></div></td></tr>');
  $("customersBox").innerHTML=await tableRows(profiles.data,["Name","Phone","Address","Email/User ID"],r=>'<tr><td>'+esc(r.full_name)+'</td><td>'+esc(r.phone)+'</td><td>'+esc([r.house_number,r.street,r.area,r.landmark].filter(Boolean).join(", "))+'</td><td>'+esc(r.id)+'</td></tr>');
  $("walletsBox").innerHTML=await tableRows(wallets.data,["Customer ID","Balance"],r=>'<tr><td>'+esc(r.user_id)+'</td><td>₹'+esc(r.balance)+'</td></tr>');
  document.querySelectorAll("[data-order]").forEach(b=>b.addEventListener("click",()=>updateOrder(b.dataset.order)));
  document.querySelectorAll("[data-approve]").forEach(b=>b.addEventListener("click",()=>decideRecharge("admin_approve_recharge",b.dataset.approve)));
  document.querySelectorAll("[data-reject]").forEach(b=>b.addEventListener("click",()=>decideRecharge("admin_reject_recharge",b.dataset.reject)));
  status("Dashboard updated. Verify the UPI payment in your bank/UPI app before approving any recharge.");
 }catch(e){status("Could not load dashboard: "+e.message);}
}
async function updateOrder(id){
 const next=$("st-"+id).value;
 if(!confirm("Change order status to "+next+"?"))return;
 try{const {error}=await db.rpc("admin_update_order_status",{p_order_id:id,p_status:next});if(error)throw error;status("Order status updated.");await loadAll();}
 catch(e){status("Order update failed: "+e.message);}
}
async function decideRecharge(fn,id){
 const verb=fn==="admin_approve_recharge"?"approve and credit this recharge":"reject this recharge";
 if(!confirm("Are you sure you want to "+verb+"? For approval, verify the payment is received first."))return;
 try{const {error}=await db.rpc(fn,{p_transaction_id:id});if(error)throw error;status("Recharge request processed.");await loadAll();}
 catch(e){status("Recharge action failed: "+e.message);}
}
$("refreshBtn").addEventListener("click",loadAll);
$("logoutAdmin").addEventListener("click",async()=>{await db.auth.signOut();session=null;showDashboard(false);status("You have logged out.");});
(async()=>{const {data}=await db.auth.getSession();if(data.session){session=data.session;try{await verifyAdmin();$("adminIdentity").textContent="Signed in: "+session.user.email;showDashboard(true);await loadAll();}catch(e){await db.auth.signOut();status("Admin access denied: "+e.message);}}})();
