const tutors = [
  {id:1,name:"Ada Okafor",subject:"Mathematics",location:"Lagos",format:"Both",rate:4500,experience:"6 years' experience",bio:"Supports university students with calculus, algebra and statistics. Patient, structured teaching approach.",verified:true},
  {id:2,name:"Daniel Adebayo",subject:"Physics",location:"Ibadan",format:"Online",rate:3500,experience:"4 years' experience",bio:"Helps learners build strong foundations in mechanics, electricity and university-level physics.",verified:true},
  {id:3,name:"Mariam Yusuf",subject:"Programming",location:"Abuja",format:"Both",rate:6000,experience:"5 years' experience",bio:"Teaches Python and web development through practical, beginner-friendly projects.",verified:false}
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
    "&": "&amp;", "<": "&lt;", ">": "&gt;",
    '"': "&quot;", "'": "&#39;"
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
  Save a signed-in tutor's profile to Supabase.
  This function is also used after email confirmation and login.
*/
async function saveTutorProfile(user, details) {
  const client = window.supabaseClient;
  if (!client || !user) throw new Error("Supabase account session was not found.");

  const { error: profileError } = await client
    .from("profiles")
    .upsert({
      id: user.id,
      full_name: details.name,
      role: "tutor",
      phone: null
    }, { onConflict: "id" });

  if (profileError) throw profileError;

  const { data: existing, error: lookupError } = await client
    .from("tutor_details")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (lookupError) throw lookupError;

  const tutorDetails = {
    user_id: user.id,
    qualification: details.bio,
    subjects: details.subject,
    bio: details.bio,
    hourly_rate: Number(details.rate),
    lesson_format: details.format,
    location: details.location || "Not supplied"
  };

  let saveResult;
  if (existing) {
    saveResult = await client
      .from("tutor_details")
      .update(tutorDetails)
      .eq("user_id", user.id);
  } else {
    saveResult = await client
      .from("tutor_details")
      .insert({ id: crypto.randomUUID(), ...tutorDetails });
  }

  if (saveResult.error) throw saveResult.error;
}

/*
  The form data is saved in Supabase Auth user metadata at sign-up.
  If email confirmation is required, the next login step can finish
  writing the profile tables using this function.
*/
window.completePendingTutorProfile = async function (user) {
  const metadata = user?.user_metadata || {};
  if (metadata.role !== "tutor" || !metadata.tutor_profile) return;

  await saveTutorProfile(user, metadata.tutor_profile);

  const { error } = await window.supabaseClient.auth.updateUser({
    data: { tutor_profile: null }
  });
  if (error) throw error;
};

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
    if (!data.user) throw new Error("Supabase did not return a user account.");

    if (data.session) {
      await saveTutorProfile(data.user, {
        name: details.name.trim(),
        subject: details.subject.trim(),
        rate: Number(details.rate),
        format: details.format,
        location: details.location.trim(),
        bio: details.bio.trim()
      });
      toast("Tutor account created and profile saved. Your profile still needs verification.");
    } else {
      toast("Account created. Check your email to confirm it. Profile details will be saved after login.");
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

async function initializeTutorProfile() {
  const client = window.supabaseClient;
  if (!client) return;

  const { data: { session }, error } = await client.auth.getSession();

  if (error) {
    console.error("Session error:", error);
    return;
  }

  if (session?.user) {
    try {
      await window.completePendingTutorProfile(session.user);
      console.log("Tutor profile checked successfully.");
    } catch (error) {
      console.error("Tutor profile completion error:", error);
      toast(error.message || "Could not complete tutor profile.");
    }
  }
}

render();
initializeTutorProfile();
