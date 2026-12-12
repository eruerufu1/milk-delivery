
// Sangam Milk Delivery - Tenali
// Fixed delivery centre and 5 km service radius

const quantities = {
  toned: 0,
  fullcream: 0,
  gold: 0
};

// Fixed business delivery centre
const DELIVERY_CENTRE = {
  latitude: 16.232291,
  longitude: 80.650516
};

const DELIVERY_RADIUS_KM = 5;

let customerLocation = null;
let deliveryDistance = null;

// Calculate distance between two GPS coordinates
function calculateDistance(lat1, lon1, lat2, lon2) {
  const earthRadius = 6371;

  const toRadians = degrees => degrees * Math.PI / 180;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
    Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadius * c;
}

// Update cart quantities
function render() {
  let total = 0;

  for (const [key, value] of Object.entries(quantities)) {
    document.getElementById(`qty-${key}`).textContent = value;
    total += value;
  }

  document.getElementById("totalQty").textContent = total;
}

// Plus buttons
document.querySelectorAll("[data-plus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.plus;

    if (key in quantities) {
      quantities[key]++;
      render();
    }
  });
});

// Minus buttons
document.querySelectorAll("[data-minus]").forEach(button => {
  button.addEventListener("click", () => {
    const key = button.dataset.minus;

    if (key in quantities) {
      quantities[key] = Math.max(0, quantities[key] - 1);
      render();
    }
  });
});

// Copy UPI ID
document.getElementById("copyUpi").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText("8985937626@ybl");
    document.getElementById("copyUpi").textContent = "Copied!";
  } catch {
    alert("UPI ID: 8985937626@ybl");
  }
});

// Mobile navigation
document.getElementById("menuButton").addEventListener("click", () => {
  document.getElementById("nav").classList.toggle("open");
});

// Capture customer's GPS and check delivery area
document.getElementById("gpsButton").addEventListener("click", () => {
  const status = document.getElementById("gpsStatus");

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
    error => {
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

// Review cart
document.getElementById("reviewOrder").addEventListener("click", () => {
  const total = Object.values(quantities).reduce((sum, value) => sum + value, 0);
  const note = document.getElementById("orderNotice");

  if (!total) {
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

  note.textContent =
    `Preview: ${total} packet(s) selected. Your location is within our delivery area. Secure checkout and live order placement are not connected yet.`;
});

render();
