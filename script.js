
/* ========================================
   1. Supabase 설정
======================================== */

const SUPABASE_URL = 'https://tpbtjnqexwubctkurpqp.supabase.co';

const SUPABASE_KEY = 'sb_publishable_ShRhGoTEr207ESTQdghLBQ_ebkwaw1D';

const _supabase = (window.supabase)
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;


/* ========================================
   2. 상태 관리
======================================== */

let currentUser = null;
let currentCategory = "all";
let showFavOnly = false;
let activeSnackName = null;
let selectedSignupAllergies = [];


/* ========================================
   3. 인증 로직
======================================== */

// 비밀번호 SHA-256 해시
async function hashPassword(pw) {

    const encoder = new TextEncoder();
    const data = encoder.encode(pw);

    const hash = await crypto.subtle.digest('SHA-256', data);

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}


// 로그인 및 회원가입 모달 열기
function openModal(type) {

    document.getElementById("auth-modal").style.display = "flex";

    document.getElementById("login-form").style.display =
        type === 'login' ? 'block' : 'none';

    document.getElementById("signup-form").style.display =
        type === 'signup' ? 'block' : 'none';

    document.getElementById("modal-title").innerText =
        type === 'login' ? '로그인' : '회원가입';

    if (type === 'signup') {
        renderSignupAllergies();
    }
}


// 모달 닫기
function closeModal() {

    document.getElementById("auth-modal").style.display = "none";
}


// 회원가입 알레르기 목록
function renderSignupAllergies() {

    const container = document.getElementById("signup-allergy-list");

    if (!container) return;

    container.innerHTML = allergyTypes.map(a => `
        <div class="gh-chip ${
            selectedSignupAllergies.includes(a) ? 'active' : ''
        }" onclick="toggleSignupAllergy('${a}')">

            ${selectedSignupAllergies.includes(a) ? '🚫 ' : ''}${a}

        </div>
    `).join('');
}


// 회원가입 알레르기 선택
function toggleSignupAllergy(a) {

    if (selectedSignupAllergies.includes(a)) {

        selectedSignupAllergies =
            selectedSignupAllergies.filter(v => v !== a);

    } else {

        selectedSignupAllergies.push(a);

    }

    renderSignupAllergies();
}


// 회원가입
async function handleSignup() {

    const name = document
        .getElementById("signup-name")
        .value.trim();

    const pw = document
        .getElementById("signup-pw")
        .value.trim();

    if (!name || !pw) {
        return alert("입력 정보를 확인하세요.");
    }

    if (!_supabase) {
        return alert("서버 연결을 확인하세요.");
    }

    const hashed = await hashPassword(pw);

    const { error } = await _supabase
        .from('users')
        .insert([{
            name,
            pw: hashed,
            allergies: selectedSignupAllergies,
            favorites: [],
            ratings: {}
        }]);

    if (error) {
        return alert("가입 실패: " + error.message);
    }

    alert("가입 성공! 이제 로그인해주세요.");

    openModal('login');
}


// 로그인
async function handleLogin() {

    const name = document
        .getElementById("login-name")
        .value.trim();

    const pw = document
        .getElementById("login-pw")
        .value.trim();

    if (!name || !pw) {
        return alert("입력 정보를 확인하세요.");
    }

    if (!_supabase) {
        return alert("서버 연결을 확인하세요.");
    }

    const { data: user } = await _supabase
        .from('users')
        .select('*')
        .eq('name', name)
        .maybeSingle();

    if (!user || user.pw !== await hashPassword(pw)) {

        return alert("정보가 일치하지 않습니다.");

    }

    currentUser = user;

    localStorage.setItem("snackUser", name);

    closeModal();
    updateUI();
}


/* ========================================
   4. 사용자 UI 업데이트
======================================== */

function updateUI() {

    if (currentUser) {

        document.getElementById("auth-menu").style.display = "none";

        document.getElementById("user-menu").style.display = "flex";

        document.getElementById("header-user-name").innerText =
            `👤 ${currentUser.name}님`;

        document.getElementById("user-section").style.display = "block";

        document.getElementById("welcome-msg").innerText =
            `${currentUser.name}님, 오늘 뭐 먹을까요?`;

        document.getElementById("allergy-list").innerHTML =
            (currentUser.allergies || []).map(a => `
                <span class="gh-chip active">
                    🚫 ${a}
                </span>
            `).join('');

    }

    renderSnacks();
}


/* ========================================
   5. 간식 필터 및 목록 표시
======================================== */

function renderSnacks() {

    const list = document.getElementById("snack-list");

    if (!list) return;

    list.innerHTML = "";

    const filtered = snackNames.filter(s => {

        // 사용자 알레르기 필터
        if (
            currentUser &&
            (currentUser.allergies || []).length &&
            (
                !Array.isArray(s.allergies) ||
                currentUser.allergies.some(a =>
                    s.allergies.includes(a)
                )
            )
        ) {
            return false;
        }

        // 즐겨찾기 필터
        if (
            showFavOnly &&
            currentUser &&
            !(currentUser.favorites || []).includes(s.name)
        ) {
            return false;
        }

        // 카테고리 필터
        return currentCategory === "all" ||
               s.cat === currentCategory;

    });


    // 간식 목록 생성
    filtered.forEach(s => {

        const isFav = currentUser &&
            (currentUser.favorites || []).includes(s.name);

        const li = document.createElement("li");

        li.className = "gh-snack-item";

        li.innerHTML = `
            <span
                onclick="openSnackModal('${s.name}')"
                style="cursor:pointer; font-weight:800;"
            >
                ${s.name}
            </span>

            <button
                class="gh-fav-star ${isFav ? 'on' : ''}"
                onclick="addFavorite('${s.name}')"
                aria-label="즐겨찾기"
            >
                ${isFav ? '⭐' : '☆'}
            </button>
        `;

        list.appendChild(li);

    });
}


/* ========================================
   6. 즐겨찾기 목록 전환
======================================== */

function toggleFavorites() {

    if (!currentUser) {
        return alert("로그인 후 이용 가능합니다.");
    }

    showFavOnly = !showFavOnly;

    const btn = document.getElementById("fav-toggle-btn");

    if (btn) {

        btn.innerText = showFavOnly
            ? "👀 전체 간식 보기"
            : "⭐ 즐겨찾기 목록만 보기";

    }

    renderSnacks();
}


/* ========================================
   7. 랜덤 간식 뽑기
======================================== */

function pickRandom() {

    const items = Array.from(
        document.querySelectorAll(".gh-snack-item span")
    ).map(el => el.innerText);

    if (!items.length) {
        return alert("간식이 없습니다.");
    }

    const picked =
        items[Math.floor(Math.random() * items.length)];

    document.getElementById("result").innerHTML = `
        <div style="
            font-size:0.9rem;
            color:#888;
            margin-bottom:5px;
        ">
            🍪 오늘의 추천!
        </div>

        <div style="
            color:var(--gh-primary);
            font-size:clamp(1.25rem, 4vw, 1.5rem);
            font-weight:800;
        ">
            [ ${picked} ]
        </div>
    `;
}


/* ========================================
   8. 즐겨찾기 저장
======================================== */

async function addFavorite(name) {

    if (!currentUser) {
        return alert("로그인이 필요한 기능입니다.");
    }

    if (!_supabase) {
        return alert("서버 연결을 확인하세요.");
    }

    if (!Array.isArray(currentUser.favorites)) {
        currentUser.favorites = [];
    }

    const idx = currentUser.favorites.indexOf(name);

    if (idx > -1) {

        currentUser.favorites.splice(idx, 1);

    } else {

        currentUser.favorites.push(name);

    }

    const { error } = await _supabase
        .from('users')
        .update({
            favorites: currentUser.favorites
        })
        .eq('name', currentUser.name);

    // 저장 실패 시 이전 상태 복구
    if (error) {

        if (idx > -1) {

            currentUser.favorites.splice(idx, 0, name);

        } else {

            currentUser.favorites.pop();

        }

        alert("즐겨찾기 업데이트 실패");

    }

    renderSnacks();
}


/* ========================================
   9. 카테고리 설정
======================================== */

function setCategory(cat, e) {

    currentCategory = cat;

    document.querySelectorAll(".gh-tab-btn").forEach(b => {
        b.classList.remove("active");
    });

    if (e) {
        e.currentTarget.classList.add("active");
    }

    renderSnacks();
}


/* ========================================
   10. 간식 상세 정보
======================================== */

function openSnackModal(name) {

    activeSnackName = name;

    document.getElementById("detail-snack-name").innerText = name;

    const snackObj = snackNames.find(s => s.name === name);

    const infoEl =
        document.getElementById("detail-snack-allergies");

    if (infoEl && snackObj) {

        if (
            Array.isArray(snackObj.allergies) &&
            snackObj.allergies.length
        ) {

            infoEl.textContent =
                `⚠️ 등록된 알레르기 성분: ${
                    snackObj.allergies.join(', ')
                }. 제품 표시를 확인하세요.`;

        } else {

            infoEl.textContent =
                "알레르기 정보 미확인 — 제품 포장과 제조사 정보를 확인하세요.";

        }
    }

    document.getElementById("snack-detail-modal").style.display =
        "flex";
}


// 간식 상세 정보 닫기
function closeSnackModal() {

    document.getElementById("snack-detail-modal").style.display =
        "none";
}


/* ========================================
   11. 로그아웃
======================================== */

function logout() {

    localStorage.removeItem("snackUser");

    location.reload();
}


/* ========================================
   12. 페이지 로딩 및 기존 로그인 복구
======================================== */

window.onload = async () => {

    // 서버 응답 전에도 간식 목록 표시
    renderSnacks();

    const saved = localStorage.getItem("snackUser");

    if (saved && _supabase) {

        const { data } = await _supabase
            .from('users')
            .select('*')
            .eq('name', saved)
            .maybeSingle();

        if (data) {

            currentUser = data;

            updateUI();

        }

    } else {

        renderSnacks();

    }
};
