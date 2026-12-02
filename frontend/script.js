// ====== CONFIG: change this to wherever your FastAPI runs ======
const API_URL = "https://potato-project-1-yncr.onrender.com";
// ================================================================

const $ = (id) => document.getElementById(id);
const dropzone = $("dropzone"),
  fileInput = $("fileInput"),
  preview = $("preview"),
  placeholder = $("placeholder"),
  predictBtn = $("predictBtn"),
  clearBtn = $("clearBtn"),
  loader = $("loader"),
  errorBox = $("error"),
  result = $("result"),
  badge = $("badge"),
  confText = $("confidenceText"),
  barFill = $("barFill"),
  advice = $("advice"),
  statusEl = $("status");

$("apiLabel").textContent = API_URL;

const INFO = {
  Healthy: {
    cls: "healthy",
    text: "Your plant looks healthy. Keep monitoring regularly and maintain good watering and spacing.",
  },
  "Early Blight": {
    cls: "early",
    text: "Early blight (Alternaria solani). Remove infected leaves, avoid overhead watering, rotate crops, and consider a suitable fungicide.",
  },
  "Late Blight": {
    cls: "late",
    text: "Late blight (Phytophthora infestans) spreads fast. Remove and destroy infected plants, improve airflow, and consult a local agri expert for treatment.",
  },
};

let selectedFile = null;

// ---- API health check ----
async function checkApi() {
  try {
    const r = await fetch(`${API_URL}/ping`);
    if (!r.ok) throw new Error();
    statusEl.textContent = "online";
    statusEl.className = "status online";
  } catch {
    statusEl.textContent = "offline";
    statusEl.className = "status offline";
  }
}
checkApi();

// ---- File selection ----
dropzone.addEventListener("click", () => fileInput.click());
dropzone.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") fileInput.click();
});
fileInput.addEventListener(
  "change",
  () => fileInput.files[0] && setFile(fileInput.files[0])
);

["dragenter", "dragover"].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.add("dragover");
  })
);
["dragleave", "drop"].forEach((ev) =>
  dropzone.addEventListener(ev, (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
  })
);
dropzone.addEventListener("drop", (e) => {
  const f = e.dataTransfer.files[0];
  if (f) setFile(f);
});

function setFile(file) {
  if (!file.type.startsWith("image/"))
    return showError("Please select an image file.");
  selectedFile = file;
  preview.src = URL.createObjectURL(file);
  preview.hidden = false;
  placeholder.hidden = true;
  predictBtn.disabled = false;
  clearBtn.hidden = false;
  hideError();
  result.hidden = true;
}

clearBtn.addEventListener("click", () => {
  selectedFile = null;
  fileInput.value = "";
  preview.hidden = true;
  placeholder.hidden = false;
  predictBtn.disabled = true;
  clearBtn.hidden = true;
  result.hidden = true;
  hideError();
});

// ---- Predict ----
predictBtn.addEventListener("click", async () => {
  if (!selectedFile) return;
  hideError();
  result.hidden = true;
  loader.hidden = false;
  predictBtn.disabled = true;

  const formData = new FormData();
  formData.append("file", selectedFile); // must match FastAPI param name: file

  try {
    const res = await fetch(`${API_URL}/predict`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(`Server error (${res.status})`);
    const data = await res.json(); // { class: "...", confidence: 0.98 }
    showResult(data.class, data.confidence);
  } catch (err) {
    showError(
      `Could not get prediction. Is the API running at ${API_URL}? (${err.message})`
    );
  } finally {
    loader.hidden = true;
    predictBtn.disabled = false;
  }
});

function showResult(label, confidence) {
  const info = INFO[label] || { cls: "", text: "" };
  const pct = (confidence * 100).toFixed(1);
  badge.textContent = label;
  badge.className = `badge ${info.cls}`;
  confText.textContent = `${pct}% confident`;
  advice.textContent = info.text;
  result.hidden = false;
  barFill.style.width = "0";
  requestAnimationFrame(() => (barFill.style.width = `${pct}%`));
}

function showError(msg) {
  errorBox.textContent = msg;
  errorBox.hidden = false;
}
function hideError() {
  errorBox.hidden = true;
}
