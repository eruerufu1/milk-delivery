const SUPABASE_URL="https://psggjilnewuazegmowol.supabase.co";
const SUPABASE_KEY="sb_publishable_n-D1E4fsXMkp4HkotwVheQ_X1Mtgzhg";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let session=null;

function showAuth(mode){$("loginFields").hidden=mode!=="login";$("registerFields").hidden=mode!=="register";$("authMessage").textContent=mode==="register"?"Register with your name, mobile and email. Admin approval is required.":"Log in with your approved delivery email.";}
$("showLogin").addEventListener("click",()=>showAuth("login"));
$("showRegister").addEventListener("click",()=>showAuth("register"));
$("registerSend").addEventListener("click",async()=>{
 const email=$("regEmail").value.trim().toLowerCase(),name=$("regName").value.trim(),phone=$("regPhone").value.replace(/\D/g,"");
 if(!$("deliveryRegisterTermsAgree").checked){$("authMessage").textContent="Please read and accept the Delivery Partner Rules & Conditions.";return;}
 if(!name||!/^[6-9]\d{9}$/.test(phone)||!email){$("authMessage").textContent="Enter your name, valid 10-digit mobile and email.";return;}
 $("registerSend").disabled=true;const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:true}});
 $("authMessage").textContent=error?error.message:"Registration code sent to your email.";$("registerSend").disabled=false;
});
$("registerVerify").addEventListener("click",async()=>{
 const email=$("regEmail").value.trim().toLowerCase(),token=$("regOtp").value.trim(),name=$("regName").value.trim(),phone=$("regPhone").value.replace(/\D/g,"");
 if(!$("deliveryRegisterTermsAgree").checked){$("authMessage").textContent="Please read and accept the Delivery Partner Rules & Conditions.";return;}
 if(!name||!/^[6-9]\d{9}$/.test(phone)||!/^\d{6}$/.test(token)){$("authMessage").textContent="Check your name, mobile and six-digit code.";return;}
 $("registerVerify").disabled=true;const {data,error}=await sb.auth.verifyOtp({email,token,type:"email"});
 if(error){$("authMessage").textContent=error.message;$("registerVerify").disabled=false;return;}
 const {error:requestError}=await sb.from("delivery_signup_requests").insert({user_id:data.user.id,full_name:name,phone,status:"pending"});
 if(requestError){$("authMessage").textContent=requestError.code==="23505"?"A registration request already exists. Contact admin.":requestError.message;return;}
 await sb.auth.signOut();session=null;showAuth("login");$("authMessage").textContent="Registration submitted. Admin approval is pending. Log in after approval.";
});
\n$("sendCode").addEventListener("click",async()=>{
 const email=$("email").value.trim().toLowerCase();
 if(!$("deliveryTermsAgree").checked){$("authMessage").textContent="Please read and accept the Delivery Partner Rules & Conditions.";return;}
 if(!email){$("authMessage").textContent="Enter your registered email.";return;}
 $("sendCode").disabled=true;
 const {error}=await sb.auth.signInWithOtp({email,options:{shouldCreateUser:false}});
 $("authMessage").textContent=error?error.message:"Login code sent. Check your email.";
 $("sendCode").disabled=false;
});
$("verifyCode").addEventListener("click",async()=>{
 const email=$("email").value.trim().toLowerCase(),token=$("otp").value.trim();
 if(!$("deliveryTermsAgree").checked){$("authMessage").textContent="Please read and accept the Delivery Partner Rules & Conditions.";return;}
 if(!email||!/^\d{6}$/.test(token)){$("authMessage").textContent="Enter your email and six-digit code.";return;}
 $("verifyCode").disabled=true;
 const {data,error}=await sb.auth.verifyOtp({email,token,type:"email"});
 if(error){$("authMessage").textContent=error.message;$("verifyCode").disabled=false;return;}
 session=data.session;await loadDashboard();
});
async function loadDashboard(){
 if(!session){$("loginPanel").hidden=false;$("dashboard").hidden=true;return;}
 const {data:person,error:personError}=await sb.from("delivery_people").select("full_name,phone,is_active").eq("user_id",session.user.id).maybeSingle();
 if(personError||!person||!person.is_active){await sb.auth.signOut();session=null;$("authMessage").textContent="This login is not enabled as a delivery partner. Contact the administrator.";$("loginPanel").hidden=false;$("dashboard").hidden=true;return;}
 $("personName").textContent="Hello, "+person.full_name;
 $("today").textContent=new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
 $("loginPanel").hidden=true;$("dashboard").hidden=false;
 await loadOrders();
}
async function loadOrders(){
 $("orders").innerHTML="<p>Loading assigned orders…</p>";
 const {data,error}=await sb.from("orders").select("id,total_amount,status,delivery_address,latitude,longitude,delivery_instructions,leave_at_doorstep,recipient_name,recipient_phone,address_label,created_at,order_items(quantity,unit_price,products(name))").eq("delivery_person_id",session.user.id).in("status",["order_taken","processed"]).order("created_at",{ascending:true});
 if(error){$("orders").textContent="Could not load orders: "+error.message;return;}
 $("count").textContent=data.length;
 if(!data.length){$("orders").innerHTML='<div class="empty">No assigned deliveries right now. Pull Refresh when new orders are assigned.</div>';return;}
 $("orders").innerHTML="";
 data.forEach((o,index)=>{
  const card=document.createElement("article");card.className="order";
  const h=document.createElement("h2");const ordinals=["First","Second","Third","Fourth","Fifth","Sixth","Seventh","Eighth","Ninth","Tenth"];h.textContent=(ordinals[index]||("Order "+(index+1)))+" delivery · Order ID #"+o.id;
  const status=document.createElement("p");status.textContent="Status: "+o.status.replaceAll("_"," ").toUpperCase();
  const meta=document.createElement("div");meta.className="meta";
  const phone=o.recipient_phone||"";
  meta.textContent="Deliver to: "+(o.recipient_name||"Customer")+" · "+(o.address_label||"Address")+". "+o.delivery_address+(phone?" · Phone: "+phone:"");
  const items=document.createElement("div");items.className="items";
  items.textContent=(o.order_items||[]).map(i=>(i.products?.name||"Milk")+" × "+i.quantity).join(" · ")+" | Total ₹"+Number(o.total_amount).toFixed(2);
  card.append(h,status,meta,items);
  if(o.leave_at_doorstep){const flag=document.createElement("span");flag.className="doorstep";flag.textContent="Leave at doorstep";card.append(flag);}
  if(o.delivery_instructions){const inst=document.createElement("p");inst.textContent="Instructions: "+o.delivery_instructions;card.append(inst);}
  const actions=document.createElement("div");actions.className="actions";
  if(o.latitude!=null&&o.longitude!=null){const map=document.createElement("a");map.href="https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(o.latitude+","+o.longitude);map.target="_blank";map.rel="noopener";map.textContent="Open navigation";actions.append(map);}
  if(phone){const call=document.createElement("a");call.href="tel:"+phone;call.textContent="Call customer";actions.append(call);}
  if(o.status==="processed"){const done=document.createElement("button");done.textContent="Mark delivered";done.addEventListener("click",async()=>{if(!confirm("Confirm order #"+o.id+" has been delivered?"))return;done.disabled=true;const {error}=await sb.rpc("delivery_mark_delivered",{p_order_id:o.id});if(error){alert(error.message);done.disabled=false;}else await loadOrders();});actions.append(done);}
  else {const wait=document.createElement("span");wait.className="meta";wait.textContent="Waiting for admin to mark this order as Processed.";actions.append(wait);}
  card.append(actions);$("orders").append(card);
 });
}
$("refresh").addEventListener("click",loadOrders);
$("logout").addEventListener("click",async()=>{await sb.auth.signOut();session=null;$("dashboard").hidden=true;$("loginPanel").hidden=false;});
sb.auth.onAuthStateChange((_event,newSession)=>{session=newSession;if(session)loadDashboard();});
(async()=>{const {data}=await sb.auth.getSession();session=data.session;if(session)await loadDashboard();})();