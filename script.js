
/* ========================================
   Snack Chooser
   1. Supabase 설정 (기존 유지)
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
let searchQuery = "";
let favoriteSaving = false;


/* ========================================
   3. Microsoft Fluent 3D Emoji
======================================== */

const ALLERGY_ICONS = {
    "달걀(난류)": ["Egg", "🥚"],
    "우유": ["Glass of milk", "🥛"],
    "메밀": ["Sheaf of rice", "🌾"],
    "땅콩": ["Peanuts", "🥜"],
    "대두": ["Beans", "🫘"],
    "밀": ["Sheaf of rice", "🌾"],
    "고등어": ["Fish", "🐟"],
    "게": ["Crab", "🦀"],
    "새우": ["Shrimp", "🦐"],
    "돼지고기": ["Pig", "🐷"],
    "복숭아": ["Peach", "🍑"],
    "토마토": ["Tomato", "🍅"],
    "아황산류": ["Test tube", "🧪"],
    "호두": ["Chestnut", "🌰"],
    "닭고기": ["Chicken", "🐔"],
    "쇠고기": ["Cow", "🐮"],
    "오징어": ["Squid", "🦑"],
    "조개류(굴,전복,홍합 포함)": ["Oyster", "🦪"],
    "잣": ["Chestnut", "🌰"]
};


// Fluent Emoji 이미지 생성
function getAllergyIcon(name) {

    const [folder, fallback] =
        ALLERGY_ICONS[name] || ["Warning", "⚠️"];

    const filename = folder
        .toLowerCase()
        .replace(/ /g, "_");

    const img = document.createElement("img");

    img.className = "allergy-icon";
    img.alt = "";
    img.draggable = false;
    img.loading = "lazy";

    img.src =
        "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/" +
        encodeURIComponent(folder) +
        "/3D/" +
        filename +
        "_3d.png";

    // 이미지 로딩 실패 시 기본 이모티콘
    img.onerror = () => {
        const span = document.createElement("span");
        span.className = "allergy-icon-fallback";
        span.textContent = fallback;
        img.replaceWith(span);
    };

    return img;
}


// 알레르기 선택 버튼 생성
function createAllergyChip(name, selected, interactive) {

    const chip = document.createElement(
        interactive ? "button" : "span"
    );

    chip.className =
        "gh-chip allergy-chip" +
        (selected ? " active" : "");

    if (interactive) {
        chip.type = "button";
        chip.setAttribute("aria-pressed", String(selected));
        chip.onclick = () => toggleSignupAllergy(name);
    }

    chip.appendChild(getAllergyIcon(name));

    const label = document.createElement("span");
    label.textContent = name;
    chip.appendChild(label);

    if (selected && interactive) {
        const check = document.createElement("span");
        check.className = "allergy-check";
        check.textContent = "✓";
        chip.appendChild(check);
    }

    return chip;
}


/* ========================================
   4. 비밀번호 해시
======================================== */

async function hashPassword(pw) {

    const encoder = new TextEncoder();

    const data = encoder.encode(pw);

    const hash = await crypto.subtle.digest(
        'SHA-256',
        data
    );

    return Array.from(new Uint8Array(hash))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
}


/* ========================================
   5. 로그인 / 회원가입 모달
======================================== */

function openModal(type) {

    document.getElementById("auth-modal")
        .style.display = "flex";

    document.getElementById("login-form")
        .style.display =
        type === "login" ? "block" : "none";

    document.getElementById("signup-form")
        .style.display =
        type === "signup" ? "block" : "none";

    document.getElementById("modal-title")
        .textContent =
        type === "login" ? "로그인" : "회원가입";

    if (type === "signup") {
        renderSignupAllergies();
    }
}


function closeModal() {

    document.getElementById("auth-modal")
        .style.display = "none";
}


/* ========================================
   6. 알레르기 선택
======================================== */

function renderSignupAllergies() {

    const container =
        document.getElementById("signup-allergy-list");

    if (!container) return;

    container.replaceChildren();

    allergyTypes.forEach(name => {

        const selected =
            selectedSignupAllergies.includes(name);

        container.appendChild(
            createAllergyChip(name, selected, true)
        );

    });
}


function toggleSignupAllergy(name) {

    if (selectedSignupAllergies.includes(name)) {

        selectedSignupAllergies =
            selectedSignupAllergies.filter(
                a => a !== name
            );

    } else {

        selectedSignupAllergies.push(name);
    }

    renderSignupAllergies();
}


/* ========================================
   7. 회원가입
======================================== */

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

    try {

        const hashed = await hashPassword(pw);

        // 기존 Supabase 구조 유지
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

        selectedSignupAllergies = [];

        document.getElementById("signup-pw").value = "";
        document.getElementById("login-name").value = name;

        openModal("login");

    } catch (error) {

        console.error(error);

        alert("회원가입 중 오류가 발생했습니다.");
    }
}


/* ========================================
   8. 로그인
======================================== */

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

    try {

        const { data: user, error } = await _supabase
            .from('users')
            .select('*')
            .eq('name', name)
            .maybeSingle();

        if (error) {
            return alert("로그인 연결 오류");
        }

        if (!user || user.pw !== await hashPassword(pw)) {
            return alert("정보가 일치하지 않습니다.");
        }

        currentUser = user;

        localStorage.setItem("snackUser", name);

        document.getElementById("login-pw").value = "";

        closeModal();

        resetResult();

        updateUI();

    } catch (error) {

        console.error(error);

        alert("로그인 중 오류가 발생했습니다.");
    }
}


/* ========================================
   9. 사용자 UI
======================================== */

function updateUI() {

    if (currentUser) {

        document.getElementById("auth-menu")
            .style.display = "none";

        document.getElementById("user-menu")
            .style.display = "flex";

        document.getElementById("header-user-name")
            .textContent = `${currentUser.name}님`;

        document.getElementById("user-section")
            .style.display = "block";

        document.getElementById("welcome-msg")
            .textContent =
            `${currentUser.name}님, 오늘 뭐 먹을까요?`;

        const container =
            document.getElementById("allergy-list");

        container.replaceChildren();

        const allergies =
            Array.isArray(currentUser.allergies)
                ? currentUser.allergies
                : [];

        if (!allergies.length) {

            container.textContent =
                "선택한 알레르기가 없습니다.";

        } else {

            allergies.forEach(name => {

                container.appendChild(
                    createAllergyChip(name, true, false)
                );

            });
        }
    }

    renderSnacks();
}


/* ========================================
   10. 간식 검색창 자동 생성
   HTML 수정 필요 없음
======================================== */

function initSearch() {

    if (document.getElementById("snack-search")) return;

    const list =
        document.getElementById("snack-list");

    const wrap = document.createElement("div");

    wrap.className = "gh-search-wrap";

    const input = document.createElement("input");

    input.type = "search";
    input.id = "snack-search";
    input.className = "gh-input";
    input.placeholder = "🔍 간식 이름 검색";
    input.setAttribute("aria-label", "간식 이름 검색");

    input.addEventListener("input", e => {

        searchQuery =
            e.target.value.trim().toLowerCase();

        resetResult();

        renderSnacks();
    });

    const count = document.createElement("div");

    count.id = "snack-count";
    count.className = "gh-snack-count";

    wrap.append(input, count);

    list.parentNode.insertBefore(wrap, list);
}


/* ========================================
   11. 간식 필터
======================================== */

function getFilteredSnacks() {

    if (typeof snackNames === "undefined") {
        return [];
    }

    const allergies =
        currentUser &&
        Array.isArray(currentUser.allergies)
            ? currentUser.allergies
            : [];

    const favorites =
        currentUser &&
        Array.isArray(currentUser.favorites)
            ? currentUser.favorites
            : [];

    return snackNames.filter(snack => {

        // 알레르기 설정이 있는 경우
        if (allergies.length) {

            // 미확인 성분의 간식은 제외
            if (
                !Array.isArray(snack.allergies) ||
                !snack.allergies.length
            ) {
                return false;
            }

            // 등록된 알레르기 성분과 비교
            if (
                allergies.some(a =>
                    snack.allergies.includes(a)
                )
            ) {
                return false;
            }
        }

        // 카테고리 필터
        if (
            currentCategory !== "all" &&
            snack.cat !== currentCategory
        ) {
            return false;
        }

        // 즐겨찾기 필터
        if (
            showFavOnly &&
            !favorites.includes(snack.name)
        ) {
            return false;
        }

        // 검색 필터
        if (
            searchQuery &&
            !snack.name.toLowerCase().includes(searchQuery)
        ) {
            return false;
        }

        return true;
    });
}


/* ========================================
   12. 간식 목록 렌더링
======================================== */

function renderSnacks() {

    const list =
        document.getElementById("snack-list");

    if (!list) return;

    list.replaceChildren();

    if (typeof snackNames === "undefined") {

        list.textContent =
            "snackname.js 파일을 불러오지 못했습니다.";

        console.error("snackNames is not defined");

        return;
    }

    const filtered = getFilteredSnacks();

    const count =
        document.getElementById("snack-count");

    if (count) {
        count.textContent =
            `${filtered.length.toLocaleString()}개 / ` +
            `전체 ${snackNames.length.toLocaleString()}개`;
    }

    if (!filtered.length) {

        const empty = document.createElement("li");

        empty.className = "gh-empty";

        empty.textContent =
            "조건에 맞는 간식이 없습니다.";

        list.appendChild(empty);

        return;
    }

    const fragment = document.createDocumentFragment();

    filtered.forEach(snack => {

        const isFav =
            currentUser &&
            Array.isArray(currentUser.favorites) &&
            currentUser.favorites.includes(snack.name);

        const li = document.createElement("li");

        li.className = "gh-snack-item";

        const info = document.createElement("div");
        info.className = "gh-snack-info";

        const name = document.createElement("button");

        name.type = "button";
        name.className = "gh-snack-name";
        name.textContent = snack.name;

        name.onclick =
            () => openSnackModal(snack.name);

        info.appendChild(name);

        if (snack.kind === "idea") {

            const tag = document.createElement("small");

            tag.className = "gh-snack-tag";
            tag.textContent = "일반 간식";

            info.appendChild(tag);
        }

        const favorite = document.createElement("button");

        favorite.type = "button";

        favorite.className =
            "gh-fav-star" + (isFav ? " on" : "");

        favorite.textContent = isFav ? "⭐" : "☆";

        favorite.setAttribute(
            "aria-label",
            isFav ? "즐겨찾기 제거" : "즐겨찾기 추가"
        );

        favorite.setAttribute(
            "aria-pressed",
            String(Boolean(isFav))
        );

        favorite.onclick =
            () => addFavorite(snack.name);

        li.append(info, favorite);

        fragment.appendChild(li);

    });

    list.appendChild(fragment);
}


/* ========================================
   13. 랜덤 간식 추천
======================================== */

function resetResult() {

    document.getElementById("result")
        .textContent = "어떤 간식을 먹을까요?";
}


function pickRandom() {

    const items = getFilteredSnacks();

    if (!items.length) {
        return alert("추천할 수 있는 간식이 없습니다.");
    }

    const picked =
        items[Math.floor(Math.random() * items.length)];

    const result =
        document.getElementById("result");

    result.replaceChildren();

    const title = document.createElement("div");

    title.className = "gh-result-label";
    title.textContent = "🍪 오늘의 추천!";

    const name = document.createElement("button");

    name.type = "button";
    name.className = "gh-result-name";
    name.textContent = picked.name;

    name.onclick =
        () => openSnackModal(picked.name);

    const note = document.createElement("small");

    note.className = "gh-result-note";

    note.textContent =
        "추천은 알레르기 안전을 보장하지 않습니다. 제품 표시를 확인하세요.";

    result.append(title, name, note);
}


/* ========================================
   14. 즐겨찾기
======================================== */

function toggleFavorites() {

    if (!currentUser) {
        return alert("로그인 후 이용 가능합니다.");
    }

    showFavOnly = !showFavOnly;

    document.getElementById("fav-toggle-btn")
        .textContent = showFavOnly
        ? "👀 전체 간식 보기"
        : "⭐ 즐겨찾기 목록만 보기";

    resetResult();

    renderSnacks();
}


async function addFavorite(name) {

    if (!currentUser) {
        return alert("로그인이 필요한 기능입니다.");
    }

    if (!_supabase) {
        return alert("서버 연결을 확인하세요.");
    }

    if (favoriteSaving) return;

    favoriteSaving = true;

    const previous = Array.isArray(currentUser.favorites)
        ? [...currentUser.favorites]
        : [];

    currentUser.favorites = previous.includes(name)
        ? previous.filter(item => item !== name)
        : [...previous, name];

    renderSnacks();

    try {

        const { error } = await _supabase
            .from('users')
            .update({
                favorites: currentUser.favorites
            })
            .eq('name', currentUser.name);

        if (error) throw error;

    } catch (error) {

        currentUser.favorites = previous;

        alert("즐겨찾기 업데이트 실패");

        console.error(error);

    } finally {

        favoriteSaving = false;

        renderSnacks();
    }
}


/* ========================================
   15. 카테고리 변경
======================================== */

function setCategory(cat, e) {

    currentCategory = cat;

    document.querySelectorAll(".gh-tab-btn")
        .forEach(button =>
            button.classList.remove("active")
        );

    if (e && e.currentTarget) {

        e.currentTarget.classList.add("active");
    }

    resetResult();

    renderSnacks();
}


/* ========================================
   16. 간식 상세 모달
======================================== */

function openSnackModal(name) {

    activeSnackName = name;

    const snack =
        snackNames.find(item => item.name === name);

    if (!snack) return;

    document.getElementById("detail-snack-name")
        .textContent = name;

    const info =
        document.getElementById("detail-snack-allergies") ||
        document.getElementById("snack-detail-allergies");

    if (!info) return;

    info.replaceChildren();

    if (
        Array.isArray(snack.allergies) &&
        snack.allergies.length
    ) {

        const title = document.createElement("p");

        title.textContent = "등록된 알레르기 성분";

        const chips = document.createElement("div");

        chips.className = "gh-chips";

        snack.allergies.forEach(a => {

            chips.appendChild(
                createAllergyChip(a, true, false)
            );

        });

        info.append(title, chips);

    } else {

        const unknown = document.createElement("p");

        unknown.textContent =
            "⚠️ 알레르기 정보 미확인";

        info.appendChild(unknown);
    }

    if (snack.kind === "idea") {

        const description = document.createElement("p");

        description.textContent =
            "특정 브랜드 제품이 아닌 일반 간식 종류입니다.";

        info.appendChild(description);
    }

    const warning = document.createElement("p");

    warning.className = "gh-allergy-note";

    warning.textContent =
        "성분 정보는 검증되지 않은 참고 자료입니다. " +
        "실제 제품 포장과 교차 혼입 표시를 반드시 확인하세요.";

    info.appendChild(warning);

    document.getElementById("snack-detail-modal")
        .style.display = "flex";
}


function closeSnackModal() {

    document.getElementById("snack-detail-modal")
        .style.display = "none";
}


/* ========================================
   17. 로그아웃
======================================== */

function logout() {

    localStorage.removeItem("snackUser");

    location.reload();
}


/* ========================================
   18. 모달 편의 기능
======================================== */

function initModalEvents() {

    document.addEventListener("keydown", e => {

        if (e.key === "Escape") {

            closeModal();
            closeSnackModal();
        }

    });

    ["auth-modal", "snack-detail-modal"]
        .forEach(id => {

            const modal =
                document.getElementById(id);

            if (!modal) return;

            modal.addEventListener("click", e => {

                if (e.target === modal) {

                    modal.style.display = "none";
                }

            });
        });

    document.getElementById("login-pw")
        .addEventListener("keydown", e => {

            if (e.key === "Enter") handleLogin();

        });
}


/* ========================================
   19. 초기 실행
======================================== */

document.addEventListener("DOMContentLoaded", async () => {

    initSearch();

    initModalEvents();

    // Supabase 접속 전에도 목록 표시
    renderSnacks();

    try {

        const saved =
            localStorage.getItem("snackUser");

        if (saved && _supabase) {

            // 기존 로그인 복구 구조 유지
            const { data } = await _supabase
                .from('users')
                .select('*')
                .eq('name', saved)
                .maybeSingle();

            if (data) {

                currentUser = data;

                resetResult();

                updateUI();

            } else {

                localStorage.removeItem("snackUser");
            }
        }

    } catch (error) {

        console.error("사용자 정보 복구 실패", error);
    }

    if (typeof snackNames !== "undefined") {

        console.log(
            "🍪 Snack Chooser Ready:",
            snackNames.length,
            "개 간식"
        );
    }
});
