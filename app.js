
// Sangam Milk Delivery - Tenali

// SUPABASE CONNECTION
const SUPABASE_URL = "https://psggjilnewuazegmowol.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_n-D1E4fsXMkp4HkotwVheQ_X1Mtgzhg";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_PUBLISHABLE_KEY
);

// CART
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

// FIXED BUSINESS DELIVERY CENTRE
const DELIVERY_CENTRE = {
  latitude: 16.232291,
  longitude: 80.650516
};

const DELIVERY_RADIUS_KM = 5;

let customerLocation = null;
let deliveryDistance = null;
let currentSession = null;

// SAFE ELEMENT HELPER
function element(id) {
  return document.getElementById(id);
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

// ADD PRODUCTS
document.querySelectorAll("[data-plus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.plus;

    if (key in quantities) {
      quantities[key]++;
      render();
    }
  });
});

// REMOVE PRODUCTS
document.querySelectorAll("[data-minus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.minus;

    if (key in quantities) {
      quantities[key] = Math.max(0, quantities[key] - 1);
      render();
    }
  });
});

// COPY UPI ID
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

// CUSTOMER GPS
element("gpsButton").addEventListener("click", () => {
  const status = element("gpsStatus");

  customerLocation = null;
  deliveryDistance = null;

  if (!navigator.geolocation) {
    status.textContent = "GPS is not supported. Please enter your address.";
    return;
  }

  status.textContent = "Getting your location...";

  navigator.geolocation.getCurrentPosition(
    position => {
      const latitude = position.coords.latitude;
      const longitude = position.coords.longitude;

      customerLocation = { latitude, longitude };

      deliveryDistance = calculateDistance(
        DELIVERY_CENTRE.latitude,
        DELIVERY_CENTRE.longitude,
        latitude,
        longitude
      );

      if (deliveryDistance <= DELIVERY_RADIUS_KM) {
        status.textContent =
          `Delivery available! You are ${deliveryDistance.toFixed(2)} km from our centre.`;
      } else {
        status.textContent =
          `Sorry, your location is ${deliveryDistance.toFixed(2)} km away. Delivery is available only within 5 km.`;
      }
    },
    () => {
      status.textContent =
        "Could not get your location. Allow GPS permission or enter your address and landmark.";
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
  const status = element("loginStatus");
  const button = element("sendOtp");

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    status.textContent = "Please enter a valid email address.";
    return;
  }

  button.disabled = true;
  status.textContent = "Sending OTP...";

  try {
    const { error } = await supabaseClient.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true
      }
    });

    if (error) throw error;

    status.textContent =
      "OTP sent. Check your email inbox and spam folder. Enter the six-digit code below.";
  } catch (error) {
    status.textContent = "Could not send OTP: " + error.message;
  } finally {
    button.disabled = false;
  }
});

// VERIFY EMAIL OTP
element("verifyOtp").addEventListener("click", async () => {
  const email = element("loginEmail").value.trim();
  const token = element("loginOtp").value.trim();
  const status = element("loginStatus");
  const button = element("verifyOtp");

  if (!email) {
    status.textContent = "Enter your email address first.";
    return;
  }

  if (!/^\d{6}$/.test(token)) {
    status.textContent = "Please enter the six-digit OTP.";
    return;
  }

  button.disabled = true;
  status.textContent = "Verifying OTP...";

  try {
    const { data, error } = await supabaseClient.auth.verifyOtp({
      email,
      token,
      type: "email"
    });

    if (error) throw error;

    currentSession = data.session;
    updateLoginDisplay();

    status.textContent = "Login successful!";
    element("loginOtp").value = "";
  } catch (error) {
    status.textContent = "OTP verification failed: " + error.message;
  } finally {
    button.disabled = false;
  }
});

// LOGIN DISPLAY
function updateLoginDisplay() {
  const loggedOut = element("loggedOut");
  const loggedIn = element("loggedIn");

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

// LOGOUT
element("logoutButton").addEventListener("click", async () => {
  const { error } = await supabaseClient.auth.signOut();

  if (error) {
    element("loginStatus").textContent = "Logout failed: " + error.message;
    return;
  }

  currentSession = null;
  updateLoginDisplay();
  element("loginStatus").textContent = "You have logged out.";
});

// CHECK EXISTING LOGIN SESSION
async function checkLoginSession() {
  const { data, error } = await supabaseClient.auth.getSession();

  if (error) {
    element("loginStatus").textContent =
      "Could not check login session: " + error.message;
    return;
  }

  currentSession = data.session;
  updateLoginDisplay();
}

supabaseClient.auth.onAuthStateChange((_event, session) => {
  currentSession = session;
  updateLoginDisplay();
});

checkLoginSession();

// REVIEW CART - PREVIEW ONLY
element("reviewOrder").addEventListener("click", () => {
  const totalQuantity = Object.values(quantities).reduce(
    (sum, value) => sum + value,
    0
  );

  const note = element("orderNotice");

  if (!currentSession) {
    note.textContent = "Please login with your email before reviewing your order.";
    location.hash = "#login";
    return;
  }

  if (totalQuantity === 0) {
    note.textContent = "Please select at least one 500 ml packet.";
    return;
  }

  if (!customerLocation) {
    note.textContent = "Please capture your GPS location to check delivery availability.";
    return;
  }

  if (deliveryDistance > DELIVERY_RADIUS_KM) {
    note.textContent = "Sorry, your location is outside our 5 km delivery area.";
    return;
  }

  let totalAmount = 0;

  for (const [key, quantity] of Object.entries(quantities)) {
    totalAmount += quantity * prices[key];
  }

  note.textContent =
    `Order preview: ${totalQuantity} packet(s), estimated total ₹${totalAmount}. Your location is within our delivery area. Live wallet payment and order submission are not connected yet.`;
});

render();
