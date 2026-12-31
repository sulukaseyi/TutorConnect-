
const tutors = [
  {
    id: 1,
    name: "Ada Okafor",
    subject: "Mathematics",
    location: "Lagos",
    format: "Both",
    rate: 4500,
    experience: "6 years' experience",
    bio: "Supports university students with calculus, algebra and statistics. Patient, structured teaching approach.",
    verified: true
  },
  {
    id: 2,
    name: "Daniel Adebayo",
    subject: "Physics",
    location: "Ibadan",
    format: "Online",
    rate: 3500,
    experience: "4 years' experience",
    bio: "Helps learners build strong foundations in mechanics, electricity and university-level physics.",
    verified: true
  },
  {
    id: 3,
    name: "Mariam Yusuf",
    subject: "Programming",
    location: "Abuja",
    format: "Both",
    rate: 6000,
    experience: "5 years' experience",
    bio: "Teaches Python and web development through practical, beginner-friendly projects.",
    verified: false
  }
];

const grid = document.querySelector("#tutorGrid");
const subject = document.querySelector("#subjectFilter");
const format = document.querySelector("#formatFilter");
const price = document.querySelector("#priceFilter");
const search = document.querySelector("#searchInput");

let selectedTutor = null;

function money(n) {
  return "₦" + Number(n).toLocaleString("en-NG");
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function render() {
  const q = search.value.trim().toLowerCase();

  const list = tutors.filter(t =>
    (!subject.value || t.subject === subject.value) &&
    (!format.value || t.format === format.value || t.format === "Both") &&
    t.rate <= Number(price.value) &&
    (!q || `${t.name} ${t.location} ${t.subject}`.toLowerCase().includes(q))
  );

  document.querySelector("#resultCount").textContent =
    `${list.length} tutor${list.length === 1 ? "" : "s"}`;

  grid.innerHTML = list.map(t => `
    <article class="tutor-card">
      <div class="card-head">
        <div class="avatar">${escapeHTML(t.name.split(" ").map(x => x[0]).join("").slice(0, 2))}</div>
        <div>
          <h3>${escapeHTML(t.name)}</h3>
          <p>${escapeHTML(t.location)} · ${escapeHTML(t.experience)}</p>
        </div>
        ${t.verified
          ? '<span class="verified">✓ Verified</span>'
          : '<span class="verified" style="background:#fff5df;color:#956b1e">Review pending</span>'}
      </div>

      <div class="subject">${escapeHTML(t.subject)}</div>
      <p class="bio">${escapeHTML(t.bio)}</p>

      <div class="card-bottom">
        <div class="rate">${money(t.rate)} <small>/ hour</small></div>
        <button class="btn btn-gold" data-book="${Number(t.id)}">View & book</button>
      </div>
    </article>
  `).join("") || '<p class="muted">No tutors match these filters. Try changing your search.</p>';

  grid.querySelectorAll("[data-book]").forEach(button => {
    button.addEventListener("click", () => openBooking(Number(button.dataset.book)));
  });
}

function toast(message) {
  const element = document.querySelector("#toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 3500);
}

function openBooking(id) {
  selectedTutor = tutors.find(t => t.id === id);

  if (!selectedTutor) return;

  document.querySelector("#bookingTitle").textContent =
    `Request ${selectedTutor.subject} lessons`;

  document.querySelector("#bookingTutor").textContent =
    `${selectedTutor.name} · ${money(selectedTutor.rate)} per hour`;

  document.querySelector("#bookingDialog").showModal();
}

[subject, format, price, search].forEach(element => {
  element.addEventListener("input", render);
});

document.querySelector("#bookingForm").addEventListener("submit", event => {
  event.preventDefault();

  document.querySelector("#bookingDialog").close();

  toast("Demo request recorded locally. No tutor was contacted.");

  event.target.reset();
});

function showTutorForm() {
  document.querySelector("#tutorDialog").showModal();
}

document.querySelector("#openTutorForm").addEventListener("click", showTutorForm);
document.querySelector("#roleButton").addEventListener("click", showTutorForm);

/*
  Save tutor profile to Supabase.
*/
async function saveTutorProfile(user, details) {
  const client = window.supabaseClient;

  if (!client || !user) {
    throw new Error("Supabase account session was not found.");
  }

  const { error: profileError } = await client
    .from("Profile")
    .upsert({
      id: user.id,
      full_name: details.name,
      role: "tutor",
      phone: null
    }, { onConflict: "id" });

  if (profileError) throw profileError;

  const tutorDetails = {
    tutor_details: user.id,
    user_id: user.id,
    qualification: details.bio,
    subjects: details.subject,
    bio: details.bio,
    hourly_rate: Number(details.rate),
    lesson_format: details.format,
    location: details.location || "Not supplied"
  };

  const { error: tutorError } = await client
    .from("tutor_details")
    .upsert(tutorDetails, { onConflict: "tutor_details" });

  if (tutorError) throw tutorError;
}

/*
  Complete pending tutor profile after login.
*/
window.completePendingTutorProfile = async function(user) {
  const metadata = user?.user_metadata || {};

  if (metadata.role !== "tutor" || !metadata.tutor_profile) return;

  await saveTutorProfile(user, metadata.tutor_profile);

  const { error } = await window.supabaseClient.auth.updateUser({
    data: { tutor_profile: null }
  });

  if (error) throw error;
};

/*
  Tutor and student dashboards.
*/
async function renderAccountDashboard(user) {
  let dashboard = document.querySelector("#accountDashboard");

  if (!user) {
    dashboard?.remove();

    document.querySelector("#roleButton").hidden = false;
    document.querySelector("#openTutorForm").hidden = false;

    return;
  }

  if (!dashboard) {
    dashboard = document.createElement("section");
    dashboard.id = "accountDashboard";
    dashboard.className = "search-section";

    document.querySelector("main").prepend(dashboard);
  }

  document.querySelector("#roleButton").hidden = true;
  document.querySelector("#openTutorForm").hidden = true;

  const role = user.user_metadata?.role || "student";
  const name = user.user_metadata?.full_name || user.email;

  if (role === "tutor") {
    dashboard.innerHTML = `
      <span class="eyebrow">TUTOR ACCOUNT</span>
      <h2>Welcome, ${escapeHTML(name)}</h2>
      <p>Your tutor dashboard</p>

      <div class="tutor-card">
        <h3>Your tutor profile</h3>
        <p>Loading your profile...</p>
      </div>
    `;

    const { data, error } = await window.supabaseClient
      .from("tutor_details")
      .select("subjects, hourly_rate, lesson_format, location, bio")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      console.error("Dashboard profile error:", error);

      dashboard.querySelector(".tutor-card").innerHTML = `
        <h3>Profile unavailable</h3>
        <p>Your profile could not be loaded. Please check your account permissions.</p>
      `;

      return;
    }

    if (!data) {
      dashboard.querySelector(".tutor-card").innerHTML = `
        <h3>Profile not completed</h3>
        <p>Your tutor profile has not been completed yet.</p>
      `;

      return;
    }

    dashboard.querySelector(".tutor-card").innerHTML = `
      <h3>Your tutor profile</h3>
      <p><strong>Subject:</strong> ${escapeHTML(data.subjects)}</p>
      <p><strong>Hourly rate:</strong> ${money(data.hourly_rate)}</p>
      <p><strong>Lesson format:</strong> ${escapeHTML(data.lesson_format)}</p>
      <p><strong>Location:</strong> ${escapeHTML(data.location)}</p>
      <p><strong>Experience:</strong> ${escapeHTML(data.bio)}</p>
      <p class="muted">Profile verification is handled separately.</p>
    `;

  } else {
    dashboard.innerHTML = `
      <span class="eyebrow">STUDENT ACCOUNT</span>
      <h2>Welcome, ${escapeHTML(name)}</h2>
      <p>Your student dashboard</p>

      <div class="tutor-card">
        <h3>Start learning</h3>
        <p>Explore tutors and find someone who can help you achieve your learning goals.</p>
        <a class="btn btn-gold" href="#find">Explore tutors</a>
      </div>
    `;
  }
}

/*
  Display signed-in account information.
*/
function updateLoginButton(user) {
  const button = document.querySelector("#loginButton");

  if (button) {
    if (user) {
      const role = user.user_metadata?.role || "user";
      button.textContent = `Logout (${role})`;
      button.title = user.email || "";
    } else {
      button.textContent = "Login";
      button.title = "";
    }
  }

  renderAccountDashboard(user).catch(error => {
    console.error("Dashboard error:", error);
    toast("Dashboard could not be loaded. Please refresh.");
  });
}

/*
  Login and logout.
*/
document.querySelector("#loginButton").addEventListener("click", async () => {
  const client = window.supabaseClient;

  if (!client) {
    toast("Supabase connection is not ready.");
    return;
  }

  const { data, error } = await client.auth.getSession();

  if (error) {
    toast(error.message);
    return;
  }

  if (data.session) {
    const { error: logoutError } = await client.auth.signOut();

    if (logoutError) {
      toast(logoutError.message);
      return;
    }

    updateLoginButton(null);
    toast("You have logged out successfully.");

    return;
  }

  document.querySelector("#loginDialog").showModal();
});

document.querySelector("#closeLogin").addEventListener("click", () => {
  document.querySelector("#loginDialog").close();
});

/*
  Login form submission.
*/
document.querySelector("#loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const client = window.supabaseClient;
  const form = event.target;
  const details = Object.fromEntries(new FormData(form));
  const button = form.querySelector('button[type="submit"]');

  button.disabled = true;
  button.textContent = "Logging in...";

  try {
    const { data, error } = await client.auth.signInWithPassword({
      email: details.email.trim(),
      password: details.password
    });

    if (error) throw error;

    await window.completePendingTutorProfile(data.user);

    const role = data.user.user_metadata?.role || "user";

    updateLoginButton(data.user);

    document.querySelector("#loginDialog").close();
    form.reset();

    toast(`Welcome back! You are logged in as ${role}.`);

  } catch (error) {
    console.error("Login error:", error);
    toast(error.message || "Login failed. Please check your details.");

  } finally {
    button.disabled = false;
    button.textContent = "Login";
  }
});

/*
  Tutor registration.
*/
document.querySelector("#tutorForm").addEventListener("submit", async event => {
  event.preventDefault();

  const client = window.supabaseClient;

  if (!client) {
    toast("Supabase connection is not ready. Please refresh the page.");
    return;
  }

  const form = event.target;
  const details = Object.fromEntries(new FormData(form));
  const submitButton = form.querySelector('button[type="submit"]');

  if (!details.password || details.password.length < 8) {
    toast("Please use a password with at least 8 characters.");
    return;
  }

  if (!Number.isFinite(Number(details.rate)) || Number(details.rate) <= 0) {
    toast("Please enter a valid hourly rate.");
    return;
  }

  submitButton.disabled = true;
  submitButton.textContent = "Creating account...";

  try {
    const { data, error } = await client.auth.signUp({
      email: details.email.trim(),
      password: details.password,

      options: {
        data: {
          full_name: details.name.trim(),
          role: "tutor",

          tutor_profile: {
            name: details.name.trim(),
            subject: details.subject.trim(),
            rate: Number(details.rate),
            format: details.format,
            location: details.location.trim(),
            bio: details.bio.trim()
          }
        }
      }
    });

    if (error) throw error;

    if (!data.user) {
      throw new Error("Supabase did not return a user account.");
    }

    if (data.session) {
      await saveTutorProfile(data.user, {
        name: details.name.trim(),
        subject: details.subject.trim(),
        rate: Number(details.rate),
        format: details.format,
        location: details.location.trim(),
        bio: details.bio.trim()
      });

      updateLoginButton(data.user);

      toast("Tutor account created. Your profile still needs verification.");
    } else {
      toast("Account created. Check your email to confirm it.");
    }

    document.querySelector("#tutorDialog").close();
    form.reset();

  } catch (error) {
    console.error("Tutor registration error:", error);
    toast(error.message || "Registration failed. Please try again.");

  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Create tutor account";
  }
});

/*
  Restore existing login session.
*/
async function initializeAuth() {
  const client = window.supabaseClient;

  if (!client) {
    toast("Supabase connection is not ready.");
    return;
  }

  const { data, error } = await client.auth.getSession();

  if (error) {
    console.error("Session error:", error);
    return;
  }

  updateLoginButton(data.session?.user || null);

  client.auth.onAuthStateChange((event, session) => {
    updateLoginButton(session?.user || null);
  });
}

render();
initializeAuth();
