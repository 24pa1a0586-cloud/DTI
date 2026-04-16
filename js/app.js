import { db, auth } from '../firebase/firebase-config.js';
import {
    collection, getDocs, doc, getDoc, addDoc, query, where, serverTimestamp, orderBy, setDoc
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import {
    createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut, updateProfile
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// --- Global UI Logic ---

// Listen to Auth State
onAuthStateChanged(auth, (user) => {
    const loginBtn = document.getElementById('nav-login-btn');
    const signupBtn = document.getElementById('nav-signup-btn'); // Only on index

    if (user) {
        if (loginBtn) {
            loginBtn.textContent = 'Log out';
            loginBtn.href = '#';
            loginBtn.onclick = async (e) => {
                e.preventDefault();
                await signOut(auth);
                window.location.reload();
            };
        }
        if (signupBtn) {
            signupBtn.classList.add('hidden'); // Hide sign up button
        }
    } else {
        if (loginBtn) {
            loginBtn.textContent = 'Log in';
            loginBtn.href = 'login.html';
            loginBtn.onclick = null;
        }
    }
});

// Simple Router
document.addEventListener('DOMContentLoaded', () => {
    const path = window.location.pathname;

    if (path.includes('login.html')) {
        setupAuth();
        populateCollegesDropdown(); // Load colleges for registration
    } else if (path.includes('colleges.html')) {
        loadDirectory();
        setupSeeder();
    } else if (path.includes('college.html')) {
        loadCollegeDetails();
    } else { // assume index.html
        loadHomePage();
    }
});

// --- Page Specific Logic ---

// 1. Home Page
async function loadHomePage() {
    setupSearch();
    try {
        const q = query(collection(db, "Colleges"), orderBy("name"));
        // For simplicity, just fetch all and slice, or just limit.
        const snapshot = await getDocs(q);
        const grid = document.getElementById('popular-colleges-grid');

        if (snapshot.empty) {
            grid.innerHTML = '<p class="col-span-full text-slate-500 text-center">No colleges found. Visit Directory to generate sample data.</p>';
            return;
        }

        let html = '';
        let count = 0;
        snapshot.forEach(doc => {
            if (count >= 3) return; // Show max 3 on home
            const data = doc.data();
            html += generateCollegeCard(doc.id, data);
            count++;
        });

        grid.innerHTML = html;

        // Load recent discussions mock/real
        const dq = query(collection(db, "Questions"), orderBy("createdAt", "desc"));
        const dSnap = await getDocs(dq);
        const dContainer = document.getElementById('recent-discussions-container');

        if (dSnap.empty) {
            dContainer.innerHTML = '<div class="text-center text-slate-500 py-4 border-2 border-dashed border-slate-200 rounded-xl">No active discussions yet.</div>';
        } else {
            let dHtml = '';
            let dCount = 0;
            dSnap.forEach(doc => {
                if (dCount >= 3) return; // show latest 3
                const d = doc.data();
                dHtml += `
                    <div class="bg-white p-5 rounded-xl shadow-sm border border-slate-100 flex items-start gap-4 hover:shadow-md transition-shadow">
                        <div class="hidden sm:flex flex-col items-center justify-center p-3 bg-indigo-50 rounded-lg min-w-[60px]">
                            <svg class="w-6 h-6 text-indigo-600 mb-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" /></svg>
                            <span class="font-bold text-indigo-900">${d.upvotes || 0}</span>
                        </div>
                        <div>
                            <span class="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full mb-2 inline-block">New Question</span>
                            <h3 class="font-bold text-lg text-slate-900"><a href="college.html?id=${d.collegeId}" class="hover:text-indigo-600">${d.text}</a></h3>
                            <p class="text-slate-500 text-sm mt-1">Asked by ${d.authorName || 'Anonymous'}</p>
                        </div>
                    </div>
                `;
                dCount++;
            });
            dContainer.innerHTML = dHtml;
        }

    } catch (e) {
        console.error("Firebase config missing or error:", e);
    }
}

function setupSearch() {
    const searchInput = document.getElementById('college-search');
    const searchBtn = document.getElementById('search-btn');
    const resultsContainer = document.getElementById('search-results');

    if (!searchInput || !searchBtn || !resultsContainer) return;

    const performSearch = async () => {
        const queryText = searchInput.value.trim().toLowerCase();

        resultsContainer.innerHTML = '<div class="p-4 text-center text-slate-500 bg-white rounded-xl shadow-md border border-slate-100 mt-2">Searching...</div>';
        resultsContainer.classList.remove('hidden');

        if (!queryText) {
            resultsContainer.innerHTML = '';
            resultsContainer.classList.add('hidden');
            return;
        }

        try {
            // Check both collections depending on where data was seeded
            let collegesRef = collection(db, "colleges");
            let snapshot = await getDocs(collegesRef);

            if (snapshot.empty) {
                // Fallback to "Colleges" for legacy/seeder data
                collegesRef = collection(db, "Colleges");
                snapshot = await getDocs(collegesRef);
            }

            let resultsHtml = '';
            let matchCount = 0;

            snapshot.forEach(doc => {
                const data = doc.data();
                if (data.name && data.name.toLowerCase().includes(queryText)) {
                    resultsHtml += `
                        <a href="college.html?id=${doc.id}" class="block bg-white p-4 rounded-xl shadow-md border border-slate-100 hover:shadow-lg hover:border-indigo-300 transition-all mb-2">
                            <div class="flex justify-between items-center">
                                <div>
                                    <h4 class="font-bold text-slate-900 group-hover:text-indigo-600">${data.name}</h4>
                                    <p class="text-sm text-slate-500 flex items-center mt-1">
                                        <svg class="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                                        ${data.location || 'Unknown'}
                                    </p>
                                </div>
                                <!-- <div class="bg-amber-50 text-amber-700 px-2 py-1 rounded text-xs font-bold flex items-center">
                                    ★ ${data.rating || 'N/A'}
                                </div> -->
                            </div>
                        </a>
                    `;
                    matchCount++;
                }
            });

            if (matchCount === 0) {
                resultsHtml = '<div class="p-4 text-center text-slate-500 bg-white rounded-xl shadow-md border border-slate-100 mt-2">No colleges found</div>';
            }

            resultsContainer.innerHTML = resultsHtml;
        } catch (error) {
            console.error("Search error:", error);
            resultsContainer.innerHTML = '<div class="p-4 text-center text-rose-500 bg-white rounded-xl shadow-md mt-2">Error performing search</div>';
        }
    };

    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            performSearch();
        }
    });

    searchInput.addEventListener('input', () => {
        if (searchInput.value.trim() === '') {
            resultsContainer.innerHTML = '';
            resultsContainer.classList.add('hidden');
        }
    });
}

// 2. Directory Page
async function loadDirectory() {
    const grid = document.getElementById('colleges-grid');
    const noData = document.getElementById('no-colleges-msg');

    try {
        const snapshot = await getDocs(collection(db, "Colleges"));
        if (snapshot.empty) {
            grid.innerHTML = '';
            noData.classList.remove('hidden');
            return;
        }

        let html = '';
        snapshot.forEach(doc => {
            html += generateCollegeCard(doc.id, doc.data());
        });
        grid.innerHTML = html;

    } catch (e) {
        console.error("Error loading directory:", e);
        grid.innerHTML = `<div class="col-span-full py-10 text-rose-500 text-center bg-rose-50 rounded-lg">Error connecting to database. Please check your Firebase config.</div>`;
    }
}

// 3. College Details Page
async function loadCollegeDetails() {
    const urlParams = new URLSearchParams(window.location.search);
    const collegeId = urlParams.get('id');

    if (!collegeId) {
        document.getElementById('college-header-loader').innerHTML = "College ID missing in URL.";
        return;
    }

    try {
        // Load Header
        const docRef = doc(db, "Colleges", collegeId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
            const data = docSnap.data();
            document.getElementById('college-header-loader').classList.add('hidden');
            const hContent = document.getElementById('college-header-content');
            hContent.classList.remove('hidden');
            hContent.innerHTML = `
                <div class="flex items-center space-x-2 text-indigo-600 font-semibold mb-2 text-sm">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                    <span>${data.location}</span>
                </div>
                <h1 class="text-4xl lg:text-5xl font-extrabold text-slate-900 tracking-tight mb-4">${data.name}</h1>
                <div class="flex items-center space-x-6">
                    <!-- <div class="flex items-center space-x-1 bg-amber-50 text-amber-700 px-3 py-1 rounded-full font-bold text-sm">
                        <svg class="w-4 h-4 text-amber-500" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
                        <span>${data.rating} / 5</span>
                    </div> -->
                </div>
            `;

            // Load Questions & Reviews
            loadQuestions(collegeId);
            loadReviews(collegeId);
            setupForms(collegeId);

        } else {
            document.getElementById('college-header-loader').innerHTML = "College not found.";
        }
    } catch (e) {
        console.error("Error loading college details:", e);
    }
}

async function loadQuestions(collegeId) {
    const list = document.getElementById('questions-list');
    try {
        const q = query(collection(db, "Questions"), where("collegeId", "==", collegeId));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            // Sample Chat UI Loop
            list.innerHTML = `
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-4 hover:shadow-md transition-shadow relative overflow-hidden">
                    <div class="absolute top-0 right-0 px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-bl-lg">Sample Discussion</div>
                    <div class="flex items-start gap-4">
                        <div class="flex flex-col items-center">
                            <button class="p-2 text-indigo-600 bg-indigo-50 rounded hover:bg-indigo-100"><svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" /></svg></button>
                            <span class="font-bold text-slate-700 mt-1">24</span>
                        </div>
                        <div class="flex-1">
                            <div class="flex justify-between items-start mb-1">
                                <span class="font-semibold text-slate-900">Prospective Student</span>
                                <span class="text-xs text-slate-400">2 hours ago</span>
                            </div>
                            <p class="text-slate-800 mb-4 text-lg">How is the campus life and hostel accommodation for first-year students? Are there any strict curfews?</p>
                            
                            <!-- Sample Threaded Chat Reply -->
                            <div class="mt-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
                                <div class="flex items-start gap-3">
                                    <div class="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0">CS</div>
                                    <div>
                                       <div class="flex items-center gap-2 mb-1">
                                           <span class="font-semibold text-slate-900 text-sm">Current Student (Senior)</span>
                                           <span class="text-[10px] uppercase tracking-wide font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Verified</span>
                                       </div>
                                       <p class="text-slate-600 text-sm leading-relaxed">Campus life is quite vibrant! First-year hostels are separate and well-maintained. There is a curfew of 9:30 PM for freshers initially, but it gets relaxed to 11 PM after the first semester. Lots of clubs to join too!</p>
                                    </div>
                                </div>
                                
                                <!-- Inner Thread Reply -->
                                <div class="mt-4 ml-11 flex items-start gap-3">
                                    <div class="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-sm shrink-0">PS</div>
                                    <div>
                                       <div class="flex items-center gap-2 mb-1">
                                           <span class="font-semibold text-slate-900 text-sm">Prospective Student</span>
                                       </div>
                                       <p class="text-slate-600 text-sm leading-relaxed">That's really helpful, thank you! How is the wifi connectivity in these hostels?</p>
                                    </div>
                                </div>
                                
                                <!-- Inner Thread Reply 2 -->
                                <div class="mt-4 ml-11 flex items-start gap-3">
                                    <div class="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-sm shrink-0">CS</div>
                                    <div>
                                       <div class="flex items-center gap-2 mb-1">
                                           <span class="font-semibold text-slate-900 text-sm">Current Student (Senior)</span>
                                           <span class="text-[10px] uppercase tracking-wide font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 border border-emerald-200">Verified</span>
                                       </div>
                                       <p class="text-slate-600 text-sm leading-relaxed">It's pretty decent. LAN ports provide very high speed, while WiFi can be slightly patchy during peak hours. Best to bring a LAN cable!</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="text-center py-6 text-slate-500 text-sm border-t border-slate-100 mt-2">End of sample discussions. Ask a question above to start a real one!</div>
            `;
            return;
        }

        let html = '';
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            html += `
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                    <div class="flex items-start gap-4">
                        <div class="flex flex-col items-center">
                            <button onclick="alert('Upvote feature requires user authentication to prevent spam!')" class="p-2 hover:bg-slate-100 rounded text-slate-400 hover:text-indigo-600"><svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 15l7-7 7 7" /></svg></button>
                            <span class="font-bold text-slate-700">${data.upvotes || 0}</span>
                        </div>
                        <div class="flex-1">
                            <p class="font-medium text-slate-900 text-lg mb-2">${data.text}</p>
                            <div class="text-sm text-slate-500 flex justify-between">
                                <span>Asked by <span class="font-semibold">${data.authorName || 'Anonymous'}</span></span>
                            </div>
                        </div>
                    </div>
                </div>
            `;
        });
        list.innerHTML = html;
    } catch (e) {
        console.error(e);
    }
}

async function loadReviews(collegeId) {
    const list = document.getElementById('reviews-list');
    try {
        const q = query(collection(db, "Reviews"), where("collegeId", "==", collegeId));
        const snapshot = await getDocs(q);
        if (snapshot.empty) {
            // Sample Reviews
            list.innerHTML = `
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-6 relative overflow-hidden">
                    <div class="absolute top-0 right-0 px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-bl-lg">Sample Review</div>
                    <div class="flex items-center space-x-3 mb-4">
                        <div class="w-10 h-10 bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full flex items-center justify-center text-white font-bold shadow-sm">A</div>
                        <div>
                            <p class="font-bold text-slate-900">Alex J.</p>
                            <span class="text-xs text-emerald-700 font-medium bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded-full inline-block mt-1">Current Student - CS Dept</span>
                        </div>
                    </div>
                    <div class="mb-3 flex"><span class="font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-sm mr-2 shrink-0 h-fit">👍 Pros</span> <span class="text-slate-700 leading-relaxed">Excellent faculty and modern labs. The placement drive brings top tech companies like Google, Microsoft, and Amazon.</span></div>
                    <div class="mb-4 flex"><span class="font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded text-sm mr-2 shrink-0 h-fit">👎 Cons</span> <span class="text-slate-700 leading-relaxed">Hostel food can get repetitive after a few months. The main library gets extremely crowded during end-semester exams.</span></div>
                    <div class="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                        <span class="font-bold text-indigo-900 text-sm flex items-center mb-2">
                            <svg class="w-4 h-4 mr-1 text-indigo-600" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4.002z"></path></svg> 
                            Tips for Juniors
                        </span>
                        <p class="text-slate-700 text-sm leading-relaxed">Start working on personal projects from year one. Don't wait until third year to build your resume. Join the coding club early!</p>
                    </div>
                </div>

                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100 mb-6 relative overflow-hidden">
                    <div class="absolute top-0 right-0 px-3 py-1 bg-amber-100 text-amber-700 text-xs font-bold rounded-bl-lg">Sample Review</div>
                    <div class="flex items-center space-x-3 mb-4">
                        <div class="w-10 h-10 bg-gradient-to-r from-rose-400 to-orange-400 rounded-full flex items-center justify-center text-white font-bold shadow-sm">M</div>
                        <div>
                            <p class="font-bold text-slate-900">Maya S.</p>
                            <span class="text-xs text-blue-700 font-medium bg-blue-100 border border-blue-200 px-2 py-0.5 rounded-full inline-block mt-1">Alumni '23 - Mechanical</span>
                        </div>
                    </div>
                    <div class="mb-3 flex"><span class="font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded text-sm mr-2 shrink-0 h-fit">👍 Pros</span> <span class="text-slate-700 leading-relaxed">Great alumni network and beautiful green campus. Sports facilities are top-notch and host inter-college fests.</span></div>
                    <div class="mb-4 flex"><span class="font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded text-sm mr-2 shrink-0 h-fit">👎 Cons</span> <span class="text-slate-700 leading-relaxed">Some of the older buildings need renovation. Admin processes for paperwork can be slightly slow.</span></div>
                    <div class="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
                        <span class="font-bold text-indigo-900 text-sm flex items-center mb-2">
                            <svg class="w-4 h-4 mr-1 text-indigo-600" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.476.859h4.002z"></path></svg> 
                            Tips for Juniors
                        </span>
                        <p class="text-slate-700 text-sm leading-relaxed">Don't just focus on academics, balancing social life and studies here teaches you a lot. Participate in cultural events!</p>
                    </div>
                </div>
                
                <div class="text-center py-6 text-slate-500 text-sm border-t border-slate-100">End of sample reviews. Write a review above to share your experience!</div>
            `;
            return;
        }

        let html = '';
        snapshot.forEach(docSnap => {
            const data = docSnap.data();
            html += `
                <div class="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                    <div class="flex items-center space-x-3 mb-4">
                        <div class="w-10 h-10 bg-gradient-secondary rounded-full flex items-center justify-center text-white font-bold">${(data.authorName || 'A').charAt(0)}</div>
                        <div>
                            <p class="font-bold text-slate-900">${data.authorName || 'Anonymous Student'}</p>
                            <span class="text-xs text-slate-500 bg-slate-100 px-2 py-1 rounded">Current Student</span>
                        </div>
                    </div>
                    ${data.pros ? `<div class="mb-3"><span class="font-semibold text-emerald-600">👍 Pros:</span> <span class="text-slate-700">${data.pros}</span></div>` : ''}
                    ${data.cons ? `<div class="mb-3"><span class="font-semibold text-rose-600">👎 Cons:</span> <span class="text-slate-700">${data.cons}</span></div>` : ''}
                    ${data.tips ? `<div class="p-4 bg-indigo-50 rounded-lg border border-indigo-100 mt-2"><span class="font-semibold text-indigo-900 text-sm block mb-1">💡 Tips for Juniors:</span><p class="text-slate-700 text-sm">${data.tips}</p></div>` : ''}
                </div>
            `;
        });
        list.innerHTML = html;
    } catch (e) {
        console.error(e);
    }
}

function setupForms(collegeId) {
    const postQBtn = document.getElementById('post-question-btn');
    const qInput = document.getElementById('new-question-input');

    postQBtn.addEventListener('click', async () => {
        if (!qInput.value.trim()) return;

        const user = auth.currentUser;
        try {
            postQBtn.textContent = "Posting...";
            postQBtn.disabled = true;
            await addDoc(collection(db, "Questions"), {
                collegeId: collegeId,
                text: qInput.value.trim(),
                authorId: user ? user.uid : 'anonymous',
                authorName: user ? user.displayName : 'Anonymous',
                upvotes: 0,
                createdAt: serverTimestamp()
            });
            qInput.value = '';
            loadQuestions(collegeId);
        } catch (e) {
            alert('Failed to post question. Make sure Firestore is configured properly.');
            console.error(e);
        } finally {
            postQBtn.textContent = "Post Question";
            postQBtn.disabled = false;
        }
    });

    const postRBtn = document.getElementById('post-review-btn');
    const rPros = document.getElementById('review-pros');
    const rCons = document.getElementById('review-cons');
    const rTips = document.getElementById('review-tips');

    postRBtn.addEventListener('click', async () => {
        if (!rPros.value.trim() && !rCons.value.trim() && !rTips.value.trim()) return;

        const user = auth.currentUser;
        try {
            postRBtn.textContent = "Submitting...";
            postRBtn.disabled = true;
            await addDoc(collection(db, "Reviews"), {
                collegeId: collegeId,
                pros: rPros.value.trim(),
                cons: rCons.value.trim(),
                tips: rTips.value.trim(),
                authorId: user ? user.uid : 'anonymous',
                authorName: user ? user.displayName : 'Anonymous',
                upvotes: 0,
                createdAt: serverTimestamp()
            });
            rPros.value = ''; rCons.value = ''; rTips.value = '';
            // Switch back to reviews tab explicitly
            document.getElementById('tab-reviews').click();
            loadReviews(collegeId);
        } catch (e) {
            alert('Failed to post review.');
            console.error(e);
        } finally {
            postRBtn.textContent = "Submit Review";
            postRBtn.disabled = false;
        }
    });
}

// 4. Auth Logic (Login / Register)
function setupAuth() {
    const form = document.getElementById('auth-form');
    // Note: We handled preventing default and taking info mostly in html but the actual listener sits here

    document.getElementById('auth-submit-btn').addEventListener('click', async (e) => {
        e.preventDefault();

        const mode = form.dataset.mode; // 'login' or 'register'
        const email = document.getElementById('email').value;
        const pwd = document.getElementById('password').value;
        const errDiv = document.getElementById('error-message');
        const btn = document.getElementById('auth-submit-btn');

        if (!email || !pwd) {
            errDiv.textContent = "Please fill in all fields.";
            errDiv.classList.remove('hidden');
            return;
        }

        try {
            errDiv.classList.add('hidden');
            btn.disabled = true;
            btn.textContent = "Processing...";

            if (mode === 'register') {
                const name = document.getElementById('name').value;
                const role = document.getElementById('role').value;
                let finalCollegeId = null;
                let finalCollegeName = null;
                let isVerified = false;

                // --- Domain Verification Logic ---
                if (role === 'current') {
                    const collegeSelect = document.getElementById('college-select');
                    finalCollegeId = collegeSelect.value;

                    if (!finalCollegeId) {
                        throw new Error("Please select your college.");
                    }

                    // Fetch the selected college to check its domain
                    const collegeDoc = await getDoc(doc(db, "Colleges", finalCollegeId));
                    if (!collegeDoc.exists()) {
                        throw new Error("Selected college not found.");
                    }

                    const collegeData = collegeDoc.data();
                    finalCollegeName = collegeData.name;
                    const domain = collegeData.emailDomain;

                    if (!domain) {
                        throw new Error("This college does not have an email domain configured yet.");
                    }

                    // Validate domain
                    const atIndex = email.lastIndexOf('@');
                    if (atIndex === -1) {
                        throw new Error("Invalid email address format.");
                    }

                    const emailDomain = email.substring(atIndex + 1).toLowerCase();
                    if (emailDomain !== domain.toLowerCase()) {
                        throw new Error(`Please use your official college email address (ending in @${domain}).`);
                    }

                    isVerified = true;
                }
                // --- End Domain Verification Logic ---

                // Create user
                const userCredential = await createUserWithEmailAndPassword(auth, email, pwd);
                const user = userCredential.user;

                // Update profile with name
                await updateProfile(user, { displayName: name || 'Student' });

                // Save user data to Firestore
                const userData = {
                    name: name,
                    email: email,
                    role: role === 'current' ? 'current_student' : 'prospective_student',
                    verified: isVerified,
                    createdAt: serverTimestamp()
                };

                if (role === 'current') {
                    userData.collegeId = finalCollegeId;
                    userData.collegeName = finalCollegeName;
                }

                await setDoc(doc(db, "Users", user.uid), userData);

            } else {
                // Login
                await signInWithEmailAndPassword(auth, email, pwd);
            }

            // Redirect to home upon success
            window.location.href = "index.html";

        } catch (e) {
            console.error(e);
            errDiv.textContent = e.message.replace("Firebase: ", "");
            errDiv.classList.remove('hidden');
        } finally {
            btn.disabled = false;
            btn.textContent = mode === 'register' ? "Sign Up" : "Sign In";
        }
    });
}


// --- Helper Functions ---

// Populates the dropdown in login.html -> Registration
async function populateCollegesDropdown() {
    const select = document.getElementById('college-select');
    if (!select) return;

    try {
        const querySnapshot = await getDocs(collection(db, "Colleges"));
        if (querySnapshot.empty) {
            select.innerHTML = '<option value="" disabled selected>No colleges available</option>';
            return;
        }

        let html = '<option value="" disabled selected>Select your college...</option>';
        querySnapshot.forEach(docSnap => {
            const data = docSnap.data();
            html += `<option value="${docSnap.id}">${data.name}</option>`;
        });

        select.innerHTML = html;
    } catch (e) {
        console.error("Failed to load colleges for dropdown:", e);
        select.innerHTML = '<option value="" disabled selected>Error loading colleges</option>';
    }
}

function generateCollegeCard(id, data) {
    return `
        <a href="college.html?id=${id}" class="block group h-full">
            <div class="bg-white/60 backdrop-blur-xl rounded-3xl p-6 border border-white/60 shadow-[0_8px_30px_rgba(0,0,0,0.04)] hover:shadow-[0_20px_40px_rgba(79,70,229,0.12)] hover:-translate-y-2 transition-all duration-500 h-full flex flex-col relative overflow-hidden group-hover:border-indigo-200/50">
                
                <!-- Background decorative elements -->
                <div class="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-indigo-100/80 to-transparent rounded-bl-full -z-10 transition-transform duration-500 group-hover:scale-110"></div>
                
                <!-- Header with Rating flexed -->
                <div class="flex justify-between items-start mb-4">
                    <h3 class="font-bold text-xl md:text-2xl text-slate-800 group-hover:text-indigo-600 transition-colors leading-tight pr-4">
                        ${data.name}
                    </h3>
                    <!-- <div class="flex items-center space-x-1.5 bg-amber-50/80 backdrop-blur-sm text-amber-600 px-3 py-1.5 rounded-full font-bold text-sm border border-amber-100/50 shadow-sm shrink-0">
                        <svg class="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z"></path></svg>
                        <span>${data.rating}</span>
                    </div> -->
                </div>
                
                <div class="flex items-center space-x-2 text-slate-500 text-sm mb-6">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path></svg>
                    <span class="font-medium">${data.location}</span>
                </div>
                
                <div class="mt-auto flex justify-between items-center border-t border-slate-200/50 pt-5">
                    <span class="text-indigo-600 text-sm font-semibold group-hover:translate-x-1 transition-transform inline-flex items-center">
                        Explore Discussions
                        <svg class="w-4 h-4 ml-1 opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                    </span>
                    <div class="w-8 h-8 rounded-full bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-colors">
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
                    </div>
                </div>
            </div>
        </a>
    `;
}

// Dev utility to quickly populate the database since we are starting fresh
function setupSeeder() {
    const btn = document.getElementById('seed-db-btn');
    if (btn) {
        btn.addEventListener('click', async () => {
            btn.textContent = "Seeding...";
            btn.disabled = true;
            try {
                const response = await fetch('./data/colleges.json');
                const sampleColleges = await response.json();

                let count = 0;
                for (let item of sampleColleges) {
                    await addDoc(collection(db, "Colleges"), item);
                    count++;
                    btn.textContent = `Seeding... (${count}/${sampleColleges.length})`;
                }

                alert(`${count} colleges added successfully! Reloading...`);
                window.location.reload();
            } catch (e) {
                alert("Error seeding DB (check console)");
                console.error(e);
            }
        });
    }
}
