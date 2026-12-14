
// SANGAM MILK DELIVERY - TENALI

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
}

// CART BUTTONS
document.querySelectorAll("[data-plus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.plus;

    if (key in quantities) {
      quantities[key]++;
      render();
    }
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

// SEND EMAIL OTP
element("sendOtp").addEventListener("click", async () => {
  const email = element("loginEmail").value.trim();
  const button = element("sendOtp");

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    setStatus("loginStatus", "Please enter a valid email address.");
    return;
  }

  button.disabled = true;
  setStatus("loginStatus", "Sending login code...");

  try {
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true
      }
    });

    if (error) throw error;

    setStatus(
      "loginStatus",
      "Six-digit OTP sent. Check your email and spam folder."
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
  }
}

// AUTH STATE CHANGES
supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentSession = session;
  updateLoginDisplay();

  if (session) {
    // Defer profile loading until after the auth event callback.
    setTimeout(async () => { await loadCustomerProfile(); await loadWalletBalance(); }, 0);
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
    element("walletBalance").textContent = "₹" + Number(data?.balance || 0).toFixed(2);
  } catch (error) {
    element("walletBalance").textContent = "Unable to load balance";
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
  if (!Number.isInteger(amount) || amount < 1 || amount > 10000) {
    setStatus("rechargeStatus", "Enter a whole amount between ₹1 and ₹10,000.");
    return;
  }
  if (reference.length < 6 || reference.length > 80) {
    setStatus("rechargeStatus", "Enter the UPI transaction reference (at least 6 characters).");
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
    .select("id, color, size_ml")
    .eq("active", true);

  if (error) throw error;

  const products = data || [];
  const findByName = (terms) => products.find(p =>
    Number(p.size_ml) === 500 &&
    terms.some(term => String(p.name || "").toLowerCase().includes(term))
  );

  // Product identity is determined by its name, not packet colour.
  // The current database records Toned=Blue and Full Cream=Red.
  return {
    toned: findByName(["toned"]),
    fullcream: findByName(["full cream", "full-cream"]),
    gold: findByName(["gold plus"])
  };
}

element("reviewOrder").addEventListener("click", async () => {
  const note = element("orderNotice");
  const totalQuantity = Object.values(quantities).reduce((sum, value) => sum + value, 0);

  if (!currentSession) {
    note.textContent = "Please login before placing an order.";
    location.hash = "#login";
    return;
  }

  if (totalQuantity === 0) {
    note.textContent = "Please select at least one milk packet.";
    return;
  }

  if (!customerLocation || deliveryDistance === null || deliveryDistance > DELIVERY_RADIUS_KM) {
    note.textContent = "Please capture a valid GPS location within our 5 km delivery area.";
    location.hash = "#account";
    return;
  }

  const fullName = element("customerName").value.trim();
  const mobile = element("mobile").value.replace(/\D/g, "");
  const address = [
    element("houseNumber").value.trim(),
    element("street").value.trim(),
    element("area").value.trim(),
    element("landmark").value.trim()
  ].filter(Boolean).join(", ");

  if (!fullName || !/^[6-9]\d{9}$/.test(mobile) ||
      !element("houseNumber").value.trim() ||
      !element("street").value.trim() ||
      !element("area").value.trim()) {
    note.textContent = "Complete your name, valid mobile number and delivery address, then save your details.";
    location.hash = "#account";
    return;
  }

  const button = element("reviewOrder");
  button.disabled = true;
  note.textContent = "Checking products and wallet...";

  try {
    const productIds = await getActiveProductIds();
    const items = [];

    for (const key of ["toned", "fullcream", "gold"]) {
      if (quantities[key] > 0) {
        if (!productIds[key]) {
          throw new Error("The " + key + " 500ml product is not available. Please contact us.");
        }
        items.push({
          product_id: productIds[key].id,
          quantity: quantities[key]
        });
      }
    }

    const { data, error } = await supabaseClient.rpc("place_milk_order", {
      p_items: items,
      p_delivery_address: address,
      p_latitude: customerLocation.latitude,
      p_longitude: customerLocation.longitude,
      p_delivery_instructions: element("instructions").value.trim() || null,
      p_leave_at_doorstep: element("doorstep").checked
    });

    if (error) throw error;

    Object.keys(quantities).forEach(key => quantities[key] = 0);
    render();
    await loadWalletBalance();
    note.textContent = "Order placed successfully! Order number: " + data + ". Your order status is Order Taken.";
  } catch (error) {
    note.textContent = "Order not placed: " + (error.message || "Please try again.");
  } finally {
    button.disabled = false;
  }
});

// INITIALISE
render();
checkLoginSession();
