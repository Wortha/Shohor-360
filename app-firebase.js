// public/js/app-firebase.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  doc,
  setDoc,
  addDoc,
  collection,
  serverTimestamp,
  query,
  orderBy,
  getDocs,
  getDoc,
  updateDoc,
  deleteDoc,
  where
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// ================= Firebase Config =================
const firebaseConfig = {
  apiKey: "AIzaSyBBgP4ot9wUtZUeFXhqOZ7DemJLj84OdcQ",
  authDomain: "shohor360-bywor.firebaseapp.com",
  projectId: "shohor360-bywor",
  storageBucket: "shohor360-bywor.firebasestorage.app",
  messagingSenderId: "422773808409",
  appId: "1:422773808409:web:4b00585cc4f79c5afc7988"
};

console.log("🔥 Initializing Firebase...");
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
console.log("✅ Firebase initialized");

// ImgBB API Key
const imgbbAPIKey = "cc4df673f616f604d8008711a3d8374f";


// Helper: simple HTML escape - DEFINE THIS FIRST!
function escapeHtml(s) {
  if (!s) return "";
  return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
// ============== INDEX PAGE - GO TO DASHBOARD BUTTON ==============
const goDashboardBtn = document.getElementById("goDashboardBtn");
if (goDashboardBtn) {
  console.log("📍 Go to dashboard button found");
  goDashboardBtn.addEventListener("click", (e) => {
    e.preventDefault();
    const user = auth.currentUser;
    
    if (user) {
      window.location.href = "dashboard.html";
    } else {
      window.location.href = "signin.html";
    }
  });
}

// ---------------- SIGNUP ----------------
const signupForm = document.getElementById("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = document.getElementById("name")?.value.trim() || "";
    const email = document.getElementById("email")?.value.trim() || "";
    const password = document.getElementById("password")?.value || "";
    const confirmPassword = document.getElementById("confirmPassword")?.value || "";
    
    if (!name || !email || !password) {
      alert("All fields are required!");
      return;
    }
    
    if (password !== confirmPassword) {
      alert("Passwords do not match!");
      return;
    }

    if (password.length < 6) {
      alert("Password must be at least 6 characters long!");
      return;
    }
    
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const uid = userCredential.user.uid;
      
      await setDoc(doc(db, "users", uid), {
        name,
        email,
        profilePic: "Images/no_dp.jpg",
        role: "user",
        createdAt: serverTimestamp()
      });
      
      alert("Account created successfully!");
      window.location.href = 'signup-photo.html';
    } catch (err) {
      console.error(err);
      alert("Error: " + err.message);
    }
  });
}

// ---------------- SIGNIN ----------------
const signinForm = document.getElementById("signinForm");
if (signinForm) {
  signinForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = document.getElementById("email")?.value.trim() || "";
    const password = document.getElementById("password")?.value || "";
    
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;
      
      const userDocRef = doc(db, "users", user.uid);
      const userDocSnap = await getDoc(userDocRef);
      
      if (userDocSnap.exists()) {
        const userData = userDocSnap.data();
        
        if (userData.role === "admin") {
          alert("Welcome, Admin!");
          window.location.href = "admin.html";
        } else {
          alert("Login successful!");
          window.location.href = "dashboard.html";
        }
      } else {
        alert("User document not found!");
        window.location.href = "dashboard.html";
      }
    } catch (err) {
      console.error("Error signing in:", err);
      alert("Login failed: " + err.message);
    }
  });
}

// ---------------- POST CREATION ----------------
const createPostBtn = document.getElementById("createPost");

if (createPostBtn) {
  console.log("📝 Create post button found");
  createPostBtn.addEventListener("click", async () => {
    const title = document.getElementById("postTitle")?.value.trim() || "";
    const category = document.getElementById("postCategory")?.value || "";
    const content = document.getElementById("postContent")?.value.trim() || "";
    const fileInput = document.getElementById("postImage");
    const file = fileInput ? fileInput.files[0] : null;
    const locationValue = document.getElementById("locationInput")?.value.trim() || "";
    const isAnonymousChecked = document.getElementById("anonymousCheckbox")?.checked || false;
    
    if (!title || !category || !content) {
      alert("Please fill all required fields (title, category, and content).");
      return;
    }
    
    const user = auth.currentUser;
    if (!user) {
      alert("Please login first!");
      window.location.href = "signin.html";
      return;
    }
    
    createPostBtn.disabled = true;
    createPostBtn.textContent = "Creating post...";
    
    // Upload image to ImgBB (optional)
    let imageUrl = "";
    if (file) {
      try {
        console.log("📤 Uploading image to ImgBB...");
        const formData = new FormData();
        formData.append("image", file);
        const res = await fetch(`https://api.imgbb.com/1/upload?key=${imgbbAPIKey}`, {
          method: "POST",
          body: formData
        });
        const data = await res.json();
        imageUrl = data.data?.url || "";
        console.log("✅ Image uploaded:", imageUrl);
      } catch (err) {
        console.error("❌ Image upload failed:", err);
        alert("Image upload failed. Posting without image...");
      }
    }
    
    try {
      // Fetch user's profile to get name & profilePic
      let userName = "Someone";
      let userPic = "";
      
      try {
        const userDoc = await getDoc(doc(db, "users", user.uid));
        if (userDoc.exists()) {
          const ud = userDoc.data();
          userName = ud.name || user.email || "Someone";
          userPic = ud.profilePic || "";
        }
      } catch (err) {
        console.warn("⚠️ Could not read user doc:", err);
      }
      
      console.log("💾 Creating post...");
      // Create the post
      await addDoc(collection(db, "posts"), {
        title,
        category,
        content,
        imageUrl,
        location: locationValue,
        status: "Pending",
        userId: user.uid,
        userName,
        userPic,
        anonymous: !!isAnonymousChecked,
        createdAt: serverTimestamp()
      });
      
      console.log("✅ Post created successfully");
      alert("Post created successfully!");
      
      // Clear form
      document.getElementById("postTitle").value = "";
      document.getElementById("postCategory").value = "";
      document.getElementById("postContent").value = "";
      if (fileInput) fileInput.value = "";
      const locationInput = document.getElementById("locationInput");
      if (locationInput) locationInput.value = "";
      const anonCheckbox = document.getElementById("anonymousCheckbox");
      if (anonCheckbox) anonCheckbox.checked = false;
      
      createPostBtn.disabled = false;
      createPostBtn.textContent = "Post";
      
      // Refresh feed
      await displayPosts();
    } catch (err) {
      console.error("❌ Error creating post:", err);
      alert("Error: " + err.message);
      createPostBtn.disabled = false;
      createPostBtn.textContent = "Post";
    }
  });
}

// ============= GET BROWSER LOCATION =============
const getLocationBtn = document.getElementById("getLocationBtn");
const locationInput = document.getElementById("locationInput");

if (getLocationBtn) {
  getLocationBtn.addEventListener("click", async () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by this browser.");
      return;
    }
    
    getLocationBtn.disabled = true;
    getLocationBtn.textContent = "Getting location...";
    
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`);
          const data = await response.json();
          locationInput.value = data.display_name || `${lat}, ${lng}`;
        } catch (err) {
          console.error("Error fetching location name:", err);
          locationInput.value = `${lat}, ${lng}`;
        } finally {
          getLocationBtn.disabled = false;
          getLocationBtn.textContent = "📍 Use My Location";
        }
      },
      (error) => {
        alert("Unable to get location. Please allow location access.");
        console.error(error);
        getLocationBtn.disabled = false;
        getLocationBtn.textContent = "📍 Use My Location";
      }
    );
  });
}



// ---------------- DISPLAY POSTS & EDIT/DELETE ----------------
const postsContainer = document.getElementById("posts");
const displayedPostIds = new Set();

async function displayPosts(filterCategory = "All") {
  if (!postsContainer) {
    console.log("⚠️ Posts container not found on this page");
    return;
  }
  
  console.log("📋 Loading posts... Filter:", filterCategory);
  postsContainer.innerHTML = '<div class="loading">Loading posts</div>';
  displayedPostIds.clear();
  
  try {
    const postsQuery = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const snapshot = await getDocs(postsQuery);
    
    console.log("📊 Total posts in database:", snapshot.size);
    
    // Get current user & role
    const currentUser = auth.currentUser;
    let currentRole = "user";
    
    if (currentUser) {
      try {
        const userDoc = await getDoc(doc(db, "users", currentUser.uid));
        if (userDoc.exists()) currentRole = userDoc.data().role || "user";
      } catch (err) {
        console.warn("Error reading current user role:", err);
      }
    }
    
    postsContainer.innerHTML = "";
    
    if (snapshot.empty) {
      console.log("📭 No posts found");
      postsContainer.innerHTML = '<div class="empty-state"><p>No posts yet. Be the first to report an issue!</p></div>';
      return;
    }
    
    let displayedCount = 0;
    
    for (const docSnap of snapshot.docs) {
      const postId = docSnap.id;
      if (displayedPostIds.has(postId)) continue;
      displayedPostIds.add(postId);
      
      const postData = docSnap.data();
      
      // Filter by category
      if (filterCategory !== "All" && postData.category !== filterCategory) {
        continue;
      }
      
      displayedCount++;
      
      // ✅ NEW: Fetch LATEST user profile data dynamically
      let displayName = postData.userName || "Someone";
      let displayPic = "Images/no_dp.jpg";
      
      // If post has a userId and is NOT anonymous, fetch the latest user data
      if (postData.userId && !postData.anonymous) {
        try {
          const userDoc = await getDoc(doc(db, "users", postData.userId));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            displayName = userData.name || displayName;
            displayPic = userData.profilePic || "Images/no_dp.jpg";
          }
        } catch (err) {
          console.warn("Could not fetch user data for post:", postId, err);
          // Fallback to stored data
          displayPic = postData.userPic || "Images/no_dp.jpg";
        }
      } else if (postData.anonymous) {
        // Handle anonymous posts
        displayName = "Anonymous";
        displayPic = "Images/no_dp.jpg";
      } else {
        // Fallback to stored data if no userId
        displayPic = postData.userPic || "Images/no_dp.jpg";
      }
      
      let timeStr = "Just now";
      if (postData.createdAt?.toDate) {
        timeStr = postData.createdAt.toDate().toLocaleString();
      }
      
      const postEl = document.createElement("div");
      postEl.className = "post-card";
      postEl.id = postId;
      
      // Username clickable if not anonymous
      const userNameHtml = postData.anonymous ?
        `<div class="post-user-name">Anonymous</div>` :
        `<div class="post-user-name">${escapeHtml(displayName)}</div>`;
      
      postEl.innerHTML = `
        <div class="post-header">
          <img src="${displayPic}" alt="${displayName}" class="post-user-pic" onerror="this.src='Images/no_dp.jpg'">
          <div class="post-header-meta">
            ${userNameHtml}
            <div class="meta small">${escapeHtml(postData.category || 'General')} • ${timeStr}</div>
          </div>
        </div>
        <h3>${escapeHtml(postData.title)}</h3>
        <p>${escapeHtml(postData.content)}</p>
        ${postData.imageUrl ? `<img src="${postData.imageUrl}" class="post-image" alt="Post Image">` : ""}
        ${postData.location ? `<p>📍 Location: <a href="https://www.google.com/maps?q=${encodeURIComponent(postData.location)}" target="_blank">${escapeHtml(postData.location)}</a></p>
        <iframe width="100%" height="200" style="border:0; border-radius:8px; margin-top:6px;" loading="lazy" allowfullscreen src="https://www.google.com/maps?q=${encodeURIComponent(postData.location)}&output=embed"></iframe>` : ""}
        <p>Status: <span class="status-text" data-status="${postData.status || 'Pending'}">${escapeHtml(postData.status || "Pending")}</span></p>
      `;
      
      // Admin: status selector
      if (currentRole === "admin") {
        const sel = document.createElement("select");
        ["Pending", "Done"].forEach(opt => {
          const o = document.createElement("option");
          o.value = opt;
          o.textContent = opt;
          if (postData.status === opt) o.selected = true;
          sel.appendChild(o);
        });
        sel.addEventListener("change", async () => {
          await updateDoc(doc(db, "posts", postId), { status: sel.value });
          const statusText = postEl.querySelector(".status-text");
          statusText.textContent = sel.value;
          statusText.setAttribute("data-status", sel.value);
        });
        postEl.appendChild(sel);
      }
      
      // Owner: edit & delete controls (ONLY if current user owns the post)
      if (currentUser && postData.userId === currentUser.uid) {
        const actions = document.createElement("div");
        actions.style.marginTop = "10px";
        
        const editBtn = document.createElement("button");
        editBtn.textContent = "Edit";
        editBtn.className = "btn small";
        
        const delBtn = document.createElement("button");
        delBtn.textContent = "Delete";
        delBtn.className = "btn small danger";
        
        editBtn.addEventListener("click", async () => {
          const newTitle = prompt("Edit title:", postData.title) || postData.title;
          const newContent = prompt("Edit content:", postData.content) || postData.content;
          try {
            await updateDoc(doc(db, "posts", postId), { title: newTitle, content: newContent });
            alert("Post updated.");
            await displayPosts(filterCategory);
          } catch (err) {
            console.error("Update failed:", err);
            alert("Update failed: " + err.message);
          }
        });
        
        delBtn.addEventListener("click", async () => {
          if (!confirm("Delete this post?")) return;
          try {
            await deleteDoc(doc(db, "posts", postId));
            alert("Post deleted.");
            await displayPosts(filterCategory);
          } catch (err) {
            console.error("Delete failed:", err);
            alert("Delete failed: " + err.message);
          }
        });
        
        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        postEl.appendChild(actions);
      }
      
      postsContainer.appendChild(postEl);
    }
    
    console.log(`✅ Displayed ${displayedCount} posts (Filter: ${filterCategory})`);
    
    if (displayedCount === 0 && filterCategory !== "All") {
      postsContainer.innerHTML = `<div class="empty-state"><p>No posts in ${filterCategory} category yet.</p></div>`;
    }
    
  } catch (error) {
    console.error("❌ Error displaying posts:", error);
    postsContainer.innerHTML = '<div class="empty-state"><p>Error loading posts: ' + error.message + '</p></div>';
  }
}

// ---------------- CATEGORY FILTER (UI) ----------------
document.querySelectorAll(".category-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    const category = btn.getAttribute("data-category");
    console.log("🏷️ Category clicked:", category);
    displayPosts(category);
    document.querySelectorAll(".category-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
  });
});

// ---------------- LOGOUT ----------------
const logoutBtn = document.getElementById("logoutBtn");
if (logoutBtn) {
  logoutBtn.addEventListener("click", async () => {
    await signOut(auth);
    window.location.href = "index.html";
  });
}

// ---------------- SINGLE AUTH STATE LISTENER ----------------
onAuthStateChanged(auth, async (user) => {
  console.log("🔐 Auth state changed:", user ? user.email : "No user");
  
  const usernameSpan = document.getElementById("profileLink") || document.getElementById("username");
  const topProfile = document.getElementById('topProfilePic');
  const adminBtn = document.getElementById("adminBtn");
  
  if (usernameSpan) usernameSpan.textContent = user ? (user.email || "User") : "";
  if (adminBtn) adminBtn.style.display = "none";
  
  if (user) {
    try {
      const uDoc = await getDoc(doc(db, "users", user.uid));
      if (uDoc.exists()) {
        const ud = uDoc.data();
        const displayName = ud.name || user.email;
        const pic = ud.profilePic || 'Images/default-avatar.png';
        
        // Show on top
        if (document.getElementById('profileLink')) {
          const pl = document.getElementById('profileLink');
          pl.textContent = displayName;
          pl.href = 'profile.html';
        }
        if (topProfile) topProfile.src = pic;
        if (adminBtn && ud.role === 'admin') adminBtn.style.display = 'inline-block';
      }
    } catch (err) {
      console.warn('Could not read user role:', err);
    }
    
    // Load posts ONLY if on dashboard page
    if (window.location.pathname.includes('dashboard.html')) {
      console.log("📱 On dashboard page, loading posts...");
      await displayPosts();
    }
  } else {
    // Not logged in
    if (window.location.pathname.includes('dashboard.html')) {
      console.log("🚫 Not logged in, redirecting to signin");
      window.location.href = 'signin.html';
    }
  }
});

// Small helpers for language/theme persisted settings
(function() {
  const theme = localStorage.getItem('theme') || 'light';
  document.documentElement.setAttribute('data-theme', theme);
  console.log("🎨 Theme loaded:", theme);
})();