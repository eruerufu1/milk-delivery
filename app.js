
// FRESH MILK DELIVERY - TENALI

// SUPABASE CONNECTION
const SUPABASE_URL = "https://psggjilnewuazegmowol.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_n-D1E4fsXMkp4HkotwVheQ_X1Mtgzhg";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// PRODUCTS
const quantities = {
  toned: 0,
  fullcream: 0,
  gold: 0
};

const prices = {
  toned: 28,
  fullcream: 35,
  gold: 39
};

// FIXED BUSINESS CENTRE
const DELIVERY_CENTRE = {
  latitude: 16.232291,
  longitude: 80.650516
};

const DELIVERY_RADIUS_KM = 5;

let customerLocation = null;
let deliveryDistance = null;
let currentSession = null;
let currentWalletBalance = null;
let dailyOrderUsage = null;
let authMode = "signup";

// ELEMENT HELPER
function element(id) {
  return document.getElementById(id);
}

// STATUS HELPER
function setStatus(id, message) {
  const node = element(id);
  if (node) node.textContent = message;
}

// CART DISPLAY
function render() {
  let totalQuantity = 0;

  for (const [key, value] of Object.entries(quantities)) {
    element(`qty-${key}`).textContent = value;
    totalQuantity += value;
  }

  element("totalQty").textContent = totalQuantity;
  const limitInfo = element("dailyLimitInfo");
  if (limitInfo) {
    if (!currentSession) {
      limitInfo.textContent = "Daily limit: 15 packets total, maximum 5 of each variety. Log in to check today's usage.";
    } else if (!dailyOrderUsage) {
      limitInfo.textContent = "Daily limit: 15 packets total, maximum 5 of each variety. Checking today's usage…";
    } else {
      const remaining = Math.max(0, 15 - dailyOrderUsage.total - totalQuantity);
      limitInfo.textContent = `Daily limit: 15 total · 5 per variety. Counted for next delivery: ${dailyOrderUsage.total}/15 (Toned ${dailyOrderUsage.toned}/5, Full Cream ${dailyOrderUsage.fullcream}/5, Gold ${dailyOrderUsage.gold}/5). In cart: ${totalQuantity}. Remaining allowance: ${remaining}.`;
    }
  }
  const cartTotal = Object.entries(quantities).reduce((sum, [key, qty]) => sum + prices[key] * qty, 0);
  element("cartTotal").textContent = "₹" + cartTotal.toFixed(2);
  if (currentWalletBalance === null) {
    element("cartBalanceLine").textContent = currentSession ? "Wallet balance: Loading…" : "Wallet balance: Login to view";
    element("cartWalletCheck").textContent = "Login to compare your wallet balance with this order.";
  } else {
    element("cartBalanceLine").textContent = "Wallet balance: ₹" + currentWalletBalance.toFixed(2);
    const difference = currentWalletBalance - cartTotal;
    element("cartWalletCheck").textContent = cartTotal === 0
      ? "Add packets to see whether your wallet covers the order."
      : difference >= 0
        ? "Wallet is sufficient. ₹" + difference.toFixed(2) + " will remain after this order."
        : "Wallet is short by ₹" + Math.abs(difference).toFixed(2) + ". Please recharge before ordering.";
  }
}

// CART BUTTONS
document.querySelectorAll("[data-plus]").forEach(button => {
  button.addEventListener("click", async () => {
    const key = button.dataset.plus;
    if (!(key in quantities)) return;

    if (currentSession && !dailyOrderUsage) {
      try {
        await loadDailyOrderUsage();
      } catch (error) {
        setStatus("orderNotice", "Today's limit will be checked securely at checkout.");
      }
    }

    const usedForVariety = dailyOrderUsage?.[key] || 0;
    const usedTotal = dailyOrderUsage?.total || 0;
    const cartTotal = Object.values(quantities).reduce((sum, qty) => sum + qty, 0);

    if (usedForVariety + quantities[key] >= 5) {
      setStatus("orderNotice", "Daily limit reached: maximum 5 packets of this milk variety per customer.");
      return;
    }
    if (usedTotal + cartTotal >= 15) {
      setStatus("orderNotice", "Daily limit reached: maximum 15 packets total per customer.");
      return;
    }

    quantities[key]++;
    render();
  });
});

document.querySelectorAll("[data-minus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.minus;

    if (key in quantities) {
      quantities[key] = Math.max(0, quantities[key] - 1);
      render();
    }
  });
});

// COPY UPI
element("copyUpi").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("8985937626@ybl");
    element("copyUpi").textContent = "Copied!";
  } catch {
    alert("UPI ID: 8985937626@ybl");
  }
});

// MOBILE MENU
element("menuButton").addEventListener("click", () => {
  element("nav").classList.toggle("open");
});

// DISTANCE CALCULATION
function calculateDistance(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371;
  const radians = degrees => degrees * Math.PI / 180;

  const dLat = radians(lat2 - lat1);
  const dLon = radians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radians(lat1)) *
    Math.cos(radians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  return earthRadius * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
}

// GPS CAPTURE
element("gpsButton").addEventListener("click", () => {
  customerLocation = null;
  deliveryDistance = null;

  if (!navigator.geolocation) {
    setStatus("gpsStatus", "GPS is not supported by this browser.");
    return;
  }

  setStatus("gpsStatus", "Getting your location...");

  navigator.geolocation.getCurrentPosition(
    position => {
      customerLocation = {
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      };

      deliveryDistance = calculateDistance(
        DELIVERY_CENTRE.latitude,
        DELIVERY_CENTRE.longitude,
        customerLocation.latitude,
        customerLocation.longitude
      );

      if (deliveryDistance <= DELIVERY_RADIUS_KM) {
        setStatus(
          "gpsStatus",
          `Delivery available! Distance: ${deliveryDistance.toFixed(2)} km.`
        );
      } else {
        setStatus(
          "gpsStatus",
          `Outside delivery area. Distance: ${deliveryDistance.toFixed(2)} km.`
        );
      }
    },
    error => {
      const messages = {
        1: "Location permission denied. Allow GPS or try again.",
        2: "Location unavailable. Please try again.",
        3: "GPS timed out. Please try again."
      };

      setStatus(
        "gpsStatus",
        messages[error.code] || "Could not get your location."
      );
    },
    {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 0
    }
  );
});


element("signupMode").addEventListener("click",()=>{authMode="signup";setStatus("authModeNote","First-time signup: verify your email, then complete your customer details and first delivery address.");element("sendOtp").textContent="Send signup OTP";element("verifyOtp").textContent="Verify and continue signup";});
element("loginMode").addEventListener("click",()=>{authMode="login";setStatus("authModeNote","Returning customer: enter your registered email and verify the login code.");element("sendOtp").textContent="Send login OTP";element("verifyOtp").textContent="Verify OTP and login";});

// SEND EMAIL OTP
element("sendOtp").addEventListener("click", async () => {
  const email = element("loginEmail").value.trim();
  const button = element("sendOtp");

  if (!element("customerTermsAgree").checked) {
    setStatus("loginStatus", "Please read and accept the Terms & Conditions before continuing.");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setStatus("loginStatus", "Please enter a valid email address.");
    return;
  }

  button.disabled = true;
  setStatus("loginStatus", authMode === "signup" ? "Sending signup verification code..." : "Sending login code...");

  try {
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: authMode === "signup"
      }
    });

    if (error) throw error;

    setStatus(
      "loginStatus",
      authMode === "signup" ? "Verification code sent. Verify your email, then complete your customer details and save your first address." : "Login code sent. Check your email and spam folder."
    );
  } catch (error) {
    setStatus("loginStatus", "Could not send OTP: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// VERIFY EMAIL OTP
element("verifyOtp").addEventListener("click", async () => {
  const email = element("loginEmail").value.trim();
  const token = element("loginOtp").value.trim();
  if (!element("customerTermsAgree").checked) {
    setStatus("loginStatus", "Please read and accept the Terms & Conditions before continuing.");
    return;
  }
  const button = element("verifyOtp");

  if (!email) {
    setStatus("loginStatus", "Enter your email address first.");
    return;
  }

  if (!/^\d{6}$/.test(token)) {
    setStatus("loginStatus", "Enter the six-digit OTP.");
    return;
  }

  button.disabled = true;
  setStatus("loginStatus", "Verifying OTP...");

  try {
    const { data, error } = await supabaseClient.auth.verifyOtp({
      email,
      token,
      type: "email"
    });

    if (error) throw error;

    currentSession = data.session;
    updateLoginDisplay();

    setStatus("loginStatus", "Login successful!");
    element("loginOtp").value = "";

    await loadCustomerProfile();
    await loadWalletBalance();
    await refreshCustomerExtras();
  } catch (error) {
    setStatus("loginStatus", "Login failed: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// LOGIN DISPLAY
function updateLoginDisplay() {
  const loggedOut = element("loggedOut");
  const loggedIn = element("loggedIn");

  element("walletActions").hidden = !currentSession;
  if (currentSession) {
    loggedOut.hidden = true;
    loggedIn.hidden = false;

    element("loggedInEmail").textContent =
      currentSession.user.email || "Customer";
  } else {
    loggedOut.hidden = false;
    loggedIn.hidden = true;
    element("loggedInEmail").textContent = "";
  }
}

// LOAD CUSTOMER PROFILE
async function loadCustomerProfile() {
  if (!currentSession) return;

  setStatus("profileStatus", "Loading your saved details...");

  try {
    const userId = currentSession.user.id;

    const { data, error } = await supabaseClient
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      setStatus(
        "profileStatus",
        "Welcome! Please enter your delivery details and save them."
      );
      return;
    }

    element("customerName").value = data.full_name || "";
    element("mobile").value = data.phone || "";
    element("houseNumber").value = data.house_number || "";
    element("street").value = data.street || "";
    element("area").value = data.area || "";
    element("landmark").value = data.landmark || "";

    if (data.latitude != null && data.longitude != null) {
      customerLocation = {
        latitude: Number(data.latitude),
        longitude: Number(data.longitude)
      };

      deliveryDistance = calculateDistance(
        DELIVERY_CENTRE.latitude,
        DELIVERY_CENTRE.longitude,
        customerLocation.latitude,
        customerLocation.longitude
      );

      setStatus(
        "gpsStatus",
        `Saved GPS location loaded. Distance: ${deliveryDistance.toFixed(2)} km.`
      );
    }

    setStatus("profileStatus", "Your saved customer details have been loaded.");
  } catch (error) {
    setStatus("profileStatus", "Could not load profile: " + error.message);
  }
}

// SAVE CUSTOMER PROFILE
element("saveProfile").addEventListener("click", async () => {
  if (!currentSession) {
    setStatus("profileStatus", "Please login before saving your details.");
    location.hash = "#login";
    return;
  }

  const fullName = element("customerName").value.trim();
  const mobile = element("mobile").value.replace(/\D/g, "");
  const houseNumber = element("houseNumber").value.trim();
  const street = element("street").value.trim();
  const area = element("area").value.trim();
  const landmark = element("landmark").value.trim();

  if (!fullName || !mobile || !houseNumber || !street || !area) {
    setStatus(
      "profileStatus",
      "Please fill in your name, mobile number, house number, street and area."
    );
    return;
  }

  if (!/^[6-9]\d{9}$/.test(mobile)) {
    setStatus("profileStatus", "Enter a valid 10-digit Indian mobile number.");
    return;
  }

  if (!customerLocation) {
    setStatus("profileStatus", "Please capture your GPS location before saving.");
    return;
  }

  if (deliveryDistance > DELIVERY_RADIUS_KM) {
    setStatus(
      "profileStatus",
      "Your GPS location is outside the 5 km delivery area."
    );
    return;
  }

  const button = element("saveProfile");
  button.disabled = true;
  setStatus("profileStatus", "Saving your customer details...");

  try {
    const profile = {
      id: currentSession.user.id,
      full_name: fullName,
      phone: mobile,
      house_number: houseNumber,
      street: street,
      area: area,
      landmark: landmark || null,
      latitude: customerLocation.latitude,
      longitude: customerLocation.longitude
    };

    const { error } = await supabaseClient
      .from("profiles")
      .upsert(profile, { onConflict: "id" });

    if (error) throw error;

    setStatus(
      "profileStatus",
      "Your customer details and delivery location were saved successfully!"
    );
  } catch (error) {
    setStatus(
      "profileStatus",
      "Could not save your details: " + error.message
    );
  } finally {
    button.disabled = false;
  }
});

// LOGOUT
element("logoutButton").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    setStatus("loginStatus", "Logout failed: " + error.message);
    return;
  }

  currentSession = null;
  dailyOrderUsage = null;
  element("walletActions").hidden = true;
  customerLocation = null;
  deliveryDistance = null;

  updateLoginDisplay();

  setStatus("loginStatus", "You have logged out.");
  setStatus("profileStatus", "Login to view or update your details.");
  setStatus("gpsStatus", "Capture your delivery location.");

  [
    "customerName",
    "mobile",
    "houseNumber",
    "street",
    "area",
    "landmark"
  ].forEach(id => {
    element(id).value = "";
  });
});

// CHECK EXISTING SESSION
async function checkLoginSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    setStatus("loginStatus", "Session error: " + error.message);
    return;
  }

  currentSession = data.session;
  updateLoginDisplay();

  if (currentSession) {
    await loadCustomerProfile();
    await loadWalletBalance();
    await refreshCustomerExtras();
  }
}

// AUTH STATE CHANGES
supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentSession = session;
  updateLoginDisplay();

  if (session) {
    // Defer profile loading until after the auth event callback.
    setTimeout(async () => { await loadCustomerProfile(); await loadWalletBalance(); await refreshCustomerExtras(); }, 0);
  }
});

// WALLET BALANCE AND MANUAL UPI RECHARGE REQUESTS
async function loadWalletBalance() {
  if (!currentSession) {
    element("walletBalance").textContent = "Login to view balance";
    return;
  }
  try {
    const { data, error } = await supabaseClient
      .from("wallets")
      .select("balance")
      .eq("user_id", currentSession.user.id)
      .maybeSingle();
    if (error) throw error;
    currentWalletBalance = Number(data?.balance || 0);
    element("walletBalance").textContent = "₹" + currentWalletBalance.toFixed(2);
    render();
  } catch (error) {
    currentWalletBalance = null;
    element("walletBalance").textContent = "Unable to load balance";
    render();
    setStatus("rechargeStatus", "Wallet error: " + error.message);
  }
}

element("submitRecharge").addEventListener("click", async () => {
  if (!currentSession) {
    setStatus("rechargeStatus", "Please login before submitting a recharge.");
    location.hash = "#login";
    return;
  }
  const amount = Number(element("rechargeAmount").value);
  const reference = element("upiReference").value.trim();
  if (!Number.isInteger(amount) || amount < 100 || amount > 10000) {
    setStatus("rechargeStatus", "Minimum recharge is ₹100. Enter an amount between ₹100 and ₹10,000.");
    return;
  }
  if (!/^\d{12}$/.test(reference)) {
    setStatus("rechargeStatus", "Enter the valid 12-digit UPI UTR / RRN shown in your payment app.");
    return;
  }
  const button = element("submitRecharge");
  button.disabled = true;
  setStatus("rechargeStatus", "Submitting recharge request…");
  try {
    const { error } = await supabaseClient.from("wallet_transactions").insert({
      user_id: currentSession.user.id,
      amount,
      transaction_type: "recharge",
      status: "pending",
      upi_reference: reference
    });
    if (error) throw error;
    element("rechargeAmount").value = "";
    element("upiReference").value = "";
    setStatus("rechargeStatus", "Request received! It is waiting for admin verification. Your wallet balance will update after approval.");
  } catch (error) {
    setStatus("rechargeStatus", "Could not submit request: " + error.message);
  } finally {
    button.disabled = false;
  }
});

// PLACE ORDER - SECURE WALLET CHECKOUT
async function getActiveProductIds() {
  const { data, error } = await supabaseClient
    .from("products")
    .select("id, name, color, size_ml")
    .eq("active", true);

  if (error) throw error;

  const products = data || [];
  const findByName = (terms) => products.find(p =>
    Number(p.size_ml) === 500 &&
    terms.some(term => String(p.name || "").toLowerCase().includes(term))
  );

  // Product identity is determined by its name, not packet colour.
  return {
    toned: findByName(["toned"]),
    fullcream: findByName(["full cream", "full-cream"]),
    gold: findByName(["gold plus"])
  };
}

// DAILY CUSTOMER PACKET LIMITS (Asia/Kolkata calendar day)
async function loadDailyOrderUsage(productIds = null) {
  if (!currentSession) {
    dailyOrderUsage = { toned: 0, fullcream: 0, gold: 0, total: 0 };
    render();
    return dailyOrderUsage;
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(new Date());
  const part = type => parts.find(x => x.type === type)?.value;
  const indiaDate = `${part("year")}-${part("month")}-${part("day")}`;
  const dayStart = new Date(`${indiaDate}T00:00:00+05:30`);
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
  const deliveryDateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).formatToParts(dayEnd);
  const deliveryDate = `${deliveryDateParts.find(x => x.type === "year")?.value}-${deliveryDateParts.find(x => x.type === "month")?.value}-${deliveryDateParts.find(x => x.type === "day")?.value}`;

  const [{ data: orders, error: orderError }, { data: subscriptions, error: subscriptionError }, ids] = await Promise.all([
    supabaseClient
      .from("orders")
      .select("id,order_items(product_id,quantity)")
      .eq("user_id", currentSession.user.id)
      .gte("created_at", dayStart.toISOString())
      .lt("created_at", dayEnd.toISOString())
      .neq("status", "cancelled"),
    supabaseClient
      .from("milk_subscriptions")
      .select("id,milk_subscription_items(product_id,quantity)")
      .eq("user_id", currentSession.user.id)
      .eq("status", "active")
      .lte("next_delivery_date", deliveryDate),
    productIds ? Promise.resolve(productIds) : getActiveProductIds()
  ]);

  if (orderError) throw orderError;
  if (subscriptionError) throw subscriptionError;

  const keyByProductId = new Map([
    ["toned", ids.toned?.id],
    ["fullcream", ids.fullcream?.id],
    ["gold", ids.gold?.id]
  ].filter(([, id]) => id != null).map(([key, id]) => [String(id), key]));

  dailyOrderUsage = { toned: 0, fullcream: 0, gold: 0, total: 0 };
  (orders || []).forEach(order => {
    (order.order_items || []).forEach(item => {
      const quantity = Number(item.quantity || 0);
      dailyOrderUsage.total += quantity;
      const key = keyByProductId.get(String(item.product_id));
      if (key) dailyOrderUsage[key] += quantity;
    });
  });
  (subscriptions || []).forEach(subscription => {
    (subscription.milk_subscription_items || []).forEach(item => {
      const quantity = Number(item.quantity || 0);
      dailyOrderUsage.total += quantity;
      const key = keyByProductId.get(String(item.product_id));
      if (key) dailyOrderUsage[key] += quantity;
    });
  });

  render();
  return dailyOrderUsage;
}

// MULTI-ADDRESS BOOK, RECIPIENT CHECKOUT AND ORDER HISTORY
let addressLocation = null;
let savedAddresses = [];
let mapInstance = null;
let mapMarker = null;

function addressText(a) {
 return [a.house_number,a.street,a.area,a.landmark].filter(Boolean).join(", ");
}
async function loadSavedAddresses() {
 if(!currentSession) return;
 const {data,error}=await supabaseClient.from("customer_addresses").select("*").order("is_default",{ascending:false}).order("created_at");
 if(error) throw error;
 savedAddresses=data||[];
 const select=element("savedAddress");
 select.innerHTML='<option value="">Select an address</option>';
 savedAddresses.forEach(a=>{
  const opt=document.createElement("option"); opt.value=a.id; opt.textContent=(a.label||"Address")+" — "+addressText(a); select.appendChild(opt);
 });
 if(savedAddresses.length) select.value=String(savedAddresses[0].id);
}
function selectedAddress(){return savedAddresses.find(a=>String(a.id)===String(element("savedAddress").value));}
async function saveNewAddress(){
 if(!currentSession) throw new Error("Login first.");
 const fields=["addressLabel","addressRecipientName","addressRecipientPhone","addressHouse","addressStreet","addressArea"];
 const vals=fields.map(id=>element(id).value.trim());
 const [label,name,phone,house,street,area]=vals;
 const mobile=phone.replace(/\D/g,"");
 if(!name||!house||!street||!area||!/^([6-9]\d{9})$/.test(mobile)) throw new Error("Enter recipient name, valid mobile, house number, street and area.");
 if(!addressLocation) throw new Error("Use GPS or pin the address on the map.");
 const distance=calculateDistance(DELIVERY_CENTRE.latitude,DELIVERY_CENTRE.longitude,addressLocation.latitude,addressLocation.longitude);
 if(distance>5) throw new Error("This address is outside the 5 km delivery area.");
 const payload={user_id:currentSession.user.id,label:label||"Home",recipient_name:name,recipient_phone:mobile,house_number:house,street,area,landmark:element("addressLandmark").value.trim()||null,latitude:addressLocation.latitude,longitude:addressLocation.longitude,is_default:savedAddresses.length===0};
 const {error}=await supabaseClient.from("customer_addresses").insert(payload);
 if(error) throw error;
 await loadSavedAddresses();
 element("savedAddress").value=String(savedAddresses[savedAddresses.length-1].id);
 setStatus("addressStatus","Address saved successfully. Distance: "+distance.toFixed(2)+" km.");
}
element("saveAddress").addEventListener("click",async()=>{
 const b=element("saveAddress");b.disabled=true;
 try{await saveNewAddress();}catch(e){setStatus("addressStatus",e.message);}finally{b.disabled=false;}
});
element("addressGps").addEventListener("click",()=>{
 if(!navigator.geolocation){setStatus("addressGpsStatus","GPS not supported.");return;}
 setStatus("addressGpsStatus","Getting GPS location…");
 navigator.geolocation.getCurrentPosition(p=>{
  addressLocation={latitude:p.coords.latitude,longitude:p.coords.longitude};
  const d=calculateDistance(DELIVERY_CENTRE.latitude,DELIVERY_CENTRE.longitude,addressLocation.latitude,addressLocation.longitude);
  setStatus("addressGpsStatus",d<=5?"Location is in the delivery area ("+d.toFixed(2)+" km).":"Outside delivery area ("+d.toFixed(2)+" km).");
  if(mapInstance){mapInstance.setView([addressLocation.latitude,addressLocation.longitude],16);if(mapMarker)mapMarker.setLatLng([addressLocation.latitude,addressLocation.longitude]);else mapMarker=L.marker([addressLocation.latitude,addressLocation.longitude]).addTo(mapInstance);}
 },e=>setStatus("addressGpsStatus","Could not get GPS. Allow location permission and retry."),{enableHighAccuracy:true,timeout:15000});
});
element("savedAddress").addEventListener("change",()=>{const a=selectedAddress();if(a){addressLocation={latitude:a.latitude,longitude:a.longitude};}});
element("orderFor").addEventListener("change",()=>{element("otherRecipient").hidden=element("orderFor").value!=="someone_else";});
async function loadOrderHistory(){
 if(!currentSession)return;
 const {data,error}=await supabaseClient.from("orders").select("id,created_at,total_amount,status,delivery_address,recipient_name,order_for").eq("user_id",currentSession.user.id).order("created_at",{ascending:false}).limit(30);
 if(error)throw error;
 const root=element("ordersList");root.innerHTML="";
 if(!data?.length){root.textContent="No orders yet.";return;}
 data.forEach(o=>{const card=document.createElement("article");card.className="info-card";card.style.margin="12px 0";
 const h=document.createElement("h3");h.textContent="Order #"+o.id;
 const p=document.createElement("p");p.textContent=new Date(o.created_at).toLocaleString("en-IN")+" · ₹"+Number(o.total_amount).toFixed(2)+" · "+String(o.status).replaceAll("_"," ");
 const a=document.createElement("p");a.textContent=(o.recipient_name||"Customer")+" · "+o.delivery_address;
 card.append(h,p,a);root.append(card);});
}
element("reviewOrder").addEventListener("click",async()=>{
 const note=element("orderNotice");const totalQuantity=Object.values(quantities).reduce((a,b)=>a+b,0);
 if(!currentSession){note.textContent="Please login first.";location.hash="#login";return;}
 if(!totalQuantity){note.textContent="Select at least one packet.";return;}
 const addr=selectedAddress();if(!addr){note.textContent="Please save and select a delivery address.";location.hash="#addressBook";return;}
 const recipient=element("orderFor").value;
 const recipientName=recipient==="someone_else"?element("checkoutRecipientName").value.trim():null;
 const recipientPhone=recipient==="someone_else"?element("checkoutRecipientPhone").value.replace(/\D/g,""):null;
 if(recipient==="someone_else"&&(!recipientName||!/^([6-9]\d{9})$/.test(recipientPhone))){note.textContent="Enter recipient name and valid 10-digit mobile.";return;}
 const button=element("reviewOrder");button.disabled=true;note.textContent="Checking cart and wallet…";
 try{
  const ids=await getActiveProductIds();
  await loadDailyOrderUsage(ids);
  for(const key of ["toned","fullcream","gold"]){
    if((dailyOrderUsage[key]||0)+quantities[key]>5) throw new Error("Daily limit reached: maximum 5 packets of "+key+" per customer per day.");
  }
  if(dailyOrderUsage.total+totalQuantity>15) throw new Error("Daily limit reached: maximum 15 packets total per customer per day.");
  const items=[];
  for(const key of ["toned","fullcream","gold"]){if(quantities[key]>0){if(!ids[key])throw new Error("Selected milk variety is unavailable.");items.push({product_id:ids[key].id,quantity:quantities[key]});}}
  const {data,error}=await supabaseClient.rpc("place_milk_order_v2",{p_items:items,p_address_id:addr.id,p_order_for:recipient,p_recipient_name:recipientName,p_recipient_phone:recipientPhone,p_delivery_instructions:element("instructions").value.trim()||null,p_leave_at_doorstep:element("doorstep").checked});
  if(error)throw error;
  Object.keys(quantities).forEach(k=>quantities[k]=0);render();await loadDailyOrderUsage(ids);await loadWalletBalance();await loadOrderHistory();
  note.textContent="";note.className="notice order-confirmed";
  note.innerHTML="";
  const title=document.createElement("strong");title.textContent="ORDER CONFIRMED";
  const number=document.createElement("div");number.className="confirmed-number";number.textContent="Order #"+data;
  const date=document.createElement("p");date.textContent="Delivery: Next morning";
  const status=document.createElement("p");status.textContent="Current status: Order Taken";
  note.append(title,number,date,status);
 }catch(e){note.textContent="Order not placed: "+(e.message||"Please try again.");}
 finally{button.disabled=false;}
});
async function initAddressMap(){
 if(!window.L)return;
 mapInstance=L.map("addressMap").setView([16.232291,80.650516],13);
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:"© OpenStreetMap"}).addTo(mapInstance);
 L.circle([16.232291,80.650516],{radius:5000,color:"#176b43",fillOpacity:.06}).addTo(mapInstance);
 mapInstance.on("click",e=>{
  addressLocation={latitude:e.latlng.lat,longitude:e.latlng.lng};
  if(mapMarker)mapMarker.setLatLng(e.latlng);else mapMarker=L.marker(e.latlng).addTo(mapInstance);
  const d=calculateDistance(16.232291,80.650516,e.latlng.lat,e.latlng.lng);
  setStatus("addressGpsStatus",d<=5?"Pinned location is in delivery area ("+d.toFixed(2)+" km).":"Pinned location is outside 5 km ("+d.toFixed(2)+" km).");
 });
}
async function refreshCustomerExtras(){
 if(!currentSession)return;
 try{await loadSavedAddresses();await loadOrderHistory();}catch(e){setStatus("addressStatus","Could not load account details: "+e.message);}
}


// SUBSCRIPTION MANAGEMENT
async function refreshSubscriptions(){
 if(!currentSession)return;
 const {data,error}=await supabaseClient.from("milk_subscriptions").select("id,status,next_delivery_date,address_id,created_at,milk_subscription_items(product_id,quantity,products(name))").eq("user_id",currentSession.user.id).order("created_at",{ascending:false});
 if(error)throw error;
 const root=element("subscriptionList");root.innerHTML="";
 (data||[]).forEach(sub=>{
  const card=document.createElement("div");card.className="info-card";card.style.margin="10px 0";
  const h=document.createElement("h3");h.textContent="Subscription #"+sub.id+" · "+sub.status.toUpperCase();
  const p=document.createElement("p");p.textContent="Next delivery: "+sub.next_delivery_date+" · "+(sub.milk_subscription_items||[]).map(x=>(x.products?.name||"Milk")+" × "+x.quantity).join(", ");
  card.append(h,p);
  ["active","paused","stopped"].filter(x=>x!==sub.status).forEach(status=>{
   const b=document.createElement("button");b.className="outline-button";b.style.margin="4px";b.textContent=status==="active"?"Resume":status==="paused"?"Pause":"Stop";
   b.addEventListener("click",async()=>{
    const {error}=await supabaseClient.from("milk_subscriptions").update({status,updated_at:new Date().toISOString()}).eq("id",sub.id).eq("user_id",currentSession.user.id);
    if(error){setStatus("subscriptionStatus",error.message);return;} await refreshSubscriptions();
   });card.append(b);
  });
  root.append(card);
 });
 if(!data?.length)root.textContent="No active or previous subscriptions.";
}
async function refreshNotifications(){
 if(!currentSession)return;
 const {data,error}=await supabaseClient.from("app_notifications").select("id,title,message,created_at,is_read").eq("user_id",currentSession.user.id).order("created_at",{ascending:false}).limit(30);
 if(error)throw error;
 const root=element("notificationList");root.innerHTML="";
 (data||[]).forEach(n=>{const d=document.createElement("div");d.className="info-card";d.style.margin="8px 0";const h=document.createElement("b");h.textContent=n.title;const p=document.createElement("p");p.textContent=n.message;const small=document.createElement("small");small.textContent=new Date(n.created_at).toLocaleString("en-IN");d.append(h,p,small);root.append(d);});
 if(!data?.length)root.textContent="No notifications yet.";
}
element("createSubscription").addEventListener("click",async()=>{
 if(!currentSession){setStatus("subscriptionStatus","Login first.");return;}
 const addressId=Number(element("subAddress").value);
 const items=[["toned",Number(element("subToned").value)],["fullcream",Number(element("subFullcream").value)],["gold",Number(element("subGold").value)]].filter(x=>x[1]>0);
 const subscriptionTotal=items.reduce((sum,x)=>sum+x[1],0);
 if(!addressId||!items.length||items.some(x=>!Number.isInteger(x[1])||x[1]>5)||subscriptionTotal>15){setStatus("subscriptionStatus","Daily limit: maximum 5 packets of each variety and 15 packets total.");return;}
 const b=element("createSubscription");b.disabled=true;
 try{
  const a=savedAddresses.find(x=>x.id===addressId);if(!a)throw new Error("Address not found.");
  const d=calculateDistance(16.232291,80.650516,a.latitude,a.longitude);if(d>5)throw new Error("Address is outside the 5 km delivery area.");
  const {data:sub,error}=await supabaseClient.from("milk_subscriptions").insert({user_id:currentSession.user.id,address_id:addressId,status:"active",delivery_instructions:element("subInstructions").value.trim()||null}).select("id").single();
  if(error)throw error;
  const ids=await getActiveProductIds();
  const rows=items.map(([key,quantity])=>{if(!ids[key])throw new Error("A selected milk variety is unavailable.");return {subscription_id:sub.id,product_id:ids[key].id,quantity};});
  const {error:itemError}=await supabaseClient.from("milk_subscription_items").insert(rows);
  if(itemError){await supabaseClient.from("milk_subscriptions").delete().eq("id",sub.id);throw itemError;}
  setStatus("subscriptionStatus","Daily subscription started. Wallet deduction is processed automatically for the next scheduled delivery.");
  await refreshSubscriptions();
 }catch(e){setStatus("subscriptionStatus","Could not start subscription: "+e.message);}
 finally{b.disabled=false;}
});
async function refreshCustomerExtras(){
 if(!currentSession)return;
 try{
  await loadSavedAddresses();await loadOrderHistory();await loadDailyOrderUsage();await refreshSubscriptions();await refreshNotifications();
  const sel=element("subAddress");sel.innerHTML='<option value="">Choose saved address</option>';
  savedAddresses.forEach(a=>{const o=document.createElement("option");o.value=a.id;o.textContent=a.label+" — "+addressText(a);sel.append(o);});
 }catch(e){setStatus("addressStatus","Could not load account details: "+e.message);}
}

// INITIALISE
render();
checkLoginSession();
window.addEventListener("tenali-fresh-milk-app-ready",initAddressMap);
if(window.L) initAddressMap();
