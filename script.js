
/* ========================================
   SNACK CHOOSER
======================================== */


/* ========================================
   01. SUPABASE - 기존 설정 유지
======================================== */

const SUPABASE_URL = 'https://tpbtjnqexwubctkurpqp.supabase.co';

const SUPABASE_KEY = 'sb_publishable_ShRhGoTEr207ESTQdghLBQ_ebkwaw1D';

const _supabase = (window.supabase)
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;


/* ========================================
   02. STATE
======================================== */

let currentUser = null;
let currentCategory = "all";
let showFavOnly = false;
let activeSnackName = null;
let selectedSignupAllergies = [];
let searchQuery = "";
let favoriteSaving = false;
let authLoading = false;


/* ========================================
   03. HELPERS
======================================== */

function $(id) {
    return document.getElementById(id);
}

function getSnacks() {

    return typeof snackNames !== "undefined" &&
        Array.isArray(snackNames)
        ? snackNames
        : [];
}

function getAllergyTypes() {

    return typeof allergyTypes !== "undefined" &&
        Array.isArray(allergyTypes)
        ? allergyTypes
        : [];
}

function makeElement(tag, className, text) {

    const element = document.createElement(tag);

    if (className) {
        element.className = className;
    }

    if (text !== undefined) {
        element.textContent = text;
    }

    return element;
}


/* ========================================
   04. MICROSOFT FLUENT EMOJI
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


function getAllergyIcon(name) {

    const [folder, fallback] =
        ALLERGY_ICONS[name] ||
        ["Warning", "⚠️"];

    const filename = folder
        .toLowerCase()
        .replace(/ /g, "_");

    const img = document.createElement("img");

    img.className = "allergy-icon";
    img.alt = "";
    img.draggable = false;

    img.src =
        "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/" +
        encodeURIComponent(folder) +
        "/3D/" +
        filename +
        "_3d.png";

    img.onerror = () => {

        const span = makeElement(
            "span",
            "allergy-icon-fallback",
            fallback
        );

        img.replaceWith(span);
    };

    return img;
}


/* ========================================
   05. ALLERGY CARD
======================================== */

function createAllergyChip(name, selected, interactive) {

    const chip = document.createElement(
        interactive ? "button" : "span"
    );

    chip.className =
        "gh-chip allergy-chip" +
        (selected ? " active" : "");

    if (interactive) {

        chip.type = "button";

        chip.setAttribute(
            "aria-pressed",
            String(selected)
        );

        chip.onclick = () => toggleSignupAllergy(name);
    }

    chip.appendChild(getAllergyIcon(name));

    const label = makeElement("span", "", name);

    chip.appendChild(label);

    if (selected && interactive) {

        chip.appendChild(
            makeElement("span", "allergy-check", "✓")
        );
    }

    return chip;
}


/* ========================================
   06. MODAL SYSTEM
======================================== */

function showModal(id) {

    const modal = $(id);

    if (!modal) return;

    modal.style.display = "flex";

    document.body.classList.add("modal-open");

    const box = modal.querySelector(".gh-modal-box");

    if (box) box.scrollTop = 0;
}


function hideModal(id) {

    const modal = $(id);

    if (modal) {

        modal.style.display = "none";
    }

    const anyOpen = Array.from(
        document.querySelectorAll(".gh-modal")
    ).some(element =>
        element.style.display === "flex"
    );

    if (!anyOpen) {

        document.body.classList.remove("modal-open");
    }
}


function openModal(type) {

    $("login-form").style.display =
        type === "login" ? "block" : "none";

    $("signup-form").style.display =
        type === "signup" ? "block" : "none";

    $("modal-title").textContent =
        type === "login" ? "로그인" : "회원가입";

    if (type === "signup") {

        renderSignupAllergies();
    }

    showModal("auth-modal");
}


function closeModal() {

    hideModal("auth-modal");
}


function closeSnackModal() {

    hideModal("snack-detail-modal");
}


/* ========================================
   07. SIGNUP ALLERGIES
======================================== */

function renderSignupAllergies() {

    const container = $("signup-allergy-list");

    if (!container) return;

    container.replaceChildren();

    getAllergyTypes().forEach(name => {

        container.appendChild(
            createAllergyChip(
                name,
                selectedSignupAllergies.includes(name),
                true
            )
        );
    });

    if ($("allergy-selected-count")) {

        $("allergy-selected-count").textContent =
            `${selectedSignupAllergies.length}개 선택됨`;
    }
}


function toggleSignupAllergy(name) {

    const container = $("signup-allergy-list");

    const scrollPosition = container
        ? container.scrollTop
        : 0;

    if (selectedSignupAllergies.includes(name)) {

        selectedSignupAllergies =
            selectedSignupAllergies.filter(
                allergy => allergy !== name
            );

    } else {

        selectedSignupAllergies.push(name);
    }

    renderSignupAllergies();

    if (container) {

        container.scrollTop = scrollPosition;
    }
}


/* ========================================
   08. PASSWORD HASH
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
   09. AUTH LOADING
======================================== */

function setAuthLoading(value) {

    authLoading = value;

    document.querySelectorAll(
        "#auth-modal .gh-btn-submit"
    ).forEach(button => {

        button.disabled = value;

    });
}


/* ========================================
   10. SIGNUP
   기존 Supabase 쿼리 유지
======================================== */

async function handleSignup() {

    if (authLoading) return;

    const name = $("signup-name").value.trim();

    const pw = $("signup-pw").value.trim();

    if (!name || !pw) {

        return alert("이름과 비밀번호를 입력하세요.");
    }

    if (!_supabase) {

        return alert("서버 연결을 확인하세요.");
    }

    setAuthLoading(true);

    try {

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

        alert("가입 성공! 로그인해주세요.");

        selectedSignupAllergies = [];

        $("signup-pw").value = "";

        $("login-name").value = name;

        openModal("login");

    } catch (error) {

        console.error(error);

        alert("회원가입 중 오류가 발생했습니다.");

    } finally {

        setAuthLoading(false);
    }
}


/* ========================================
   11. LOGIN
   기존 Supabase 쿼리 유지
======================================== */

async function handleLogin() {

    if (authLoading) return;

    const name = $("login-name").value.trim();

    const pw = $("login-pw").value.trim();

    if (!name || !pw) {

        return alert("이름과 비밀번호를 입력하세요.");
    }

    if (!_supabase) {

        return alert("서버 연결을 확인하세요.");
    }

    setAuthLoading(true);

    try {

        const { data: user, error } = await _supabase
            .from('users')
            .select('*')
            .eq('name', name)
            .maybeSingle();

        if (error) {

            return alert("로그인 연결 오류");
        }

        if (
            !user ||
            user.pw !== await hashPassword(pw)
        ) {

            return alert("정보가 일치하지 않습니다.");
        }

        currentUser = user;

        localStorage.setItem("snackUser", name);

        $("login-pw").value = "";

        closeModal();

        resetResult();

        updateUI();

    } catch (error) {

        console.error(error);

        alert("로그인 중 오류가 발생했습니다.");

    } finally {

        setAuthLoading(false);
    }
}


/* ========================================
   12. USER UI
======================================== */

function updateUI() {

    if (currentUser) {

        $("auth-menu").style.display = "none";

        $("user-menu").style.display = "flex";

        $("header-user-name").textContent =
            `${currentUser.name}님`;

        $("user-section").style.display = "block";

        $("welcome-msg").textContent =
            `${currentUser.name}님, 오늘 뭐 먹을까요?`;

        const container = $("allergy-list");

        container.replaceChildren();

        const allergies = Array.isArray(currentUser.allergies)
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

    } else {

        $("auth-menu").style.display = "flex";

        $("user-menu").style.display = "none";

        $("user-section").style.display = "none";
    }

    renderSnacks();
}


/* ========================================
   13. SEARCH
======================================== */

function initSearch() {

    if ($("snack-search")) return;

    const list = $("snack-list");

    if (!list) return;

    const wrap = makeElement(
        "div",
        "gh-search-wrap"
    );

    const input = document.createElement("input");

    input.type = "search";

    input.id = "snack-search";

    input.className = "gh-input";

    input.placeholder = "간식 이름 검색";

    input.setAttribute(
        "aria-label",
        "간식 이름 검색"
    );

    input.addEventListener("input", event => {

        searchQuery = event.target.value
            .trim()
            .toLowerCase();

        resetResult();

        renderSnacks();
    });

    const count = makeElement(
        "div",
        "gh-snack-count"
    );

    count.id = "snack-count";

    wrap.append(input, count);

    list.parentNode.insertBefore(wrap, list);
}


/* ========================================
   14. FILTER
======================================== */

function getFilteredSnacks() {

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

    return getSnacks().filter(snack => {

        // 잘못된 데이터 제외
        if (!snack || typeof snack.name !== "string") {

            return false;
        }

        // 알레르기 필터
        if (allergies.length) {

            if (
                !Array.isArray(snack.allergies) ||
                !snack.allergies.length
            ) {

                return false;
            }

            if (
                allergies.some(allergy =>
                    snack.allergies.includes(allergy)
                )
            ) {

                return false;
            }
        }

        // 카테고리
        if (
            currentCategory !== "all" &&
            snack.cat !== currentCategory
        ) {

            return false;
        }

        // 즐겨찾기
        if (
            showFavOnly &&
            !favorites.includes(snack.name)
        ) {

            return false;
        }

        // 검색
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
   15. SNACK LIST
======================================== */

function renderSnacks() {

    const list = $("snack-list");

    if (!list) return;

    list.replaceChildren();

    if (typeof snackNames === "undefined") {

        list.appendChild(
            makeElement(
                "li",
                "gh-empty",
                "snackname.js 파일을 불러오지 못했습니다."
            )
        );

        return;
    }

    const filtered = getFilteredSnacks();

    if ($("snack-count")) {

        $("snack-count").textContent =
            `${filtered.length.toLocaleString()}개 / ` +
            `전체 ${getSnacks().length.toLocaleString()}개`;
    }

    if (!filtered.length) {

        list.appendChild(
            makeElement(
                "li",
                "gh-empty",
                "조건에 맞는 간식이 없습니다."
            )
        );

        return;
    }

    const fragment = document.createDocumentFragment();

    const favorites = new Set(
        currentUser &&
        Array.isArray(currentUser.favorites)
            ? currentUser.favorites
            : []
    );

    filtered.forEach(snack => {

        const isFav = favorites.has(snack.name);

        const li = makeElement(
            "li",
            "gh-snack-item"
        );

        const info = makeElement(
            "div",
            "gh-snack-info"
        );

        const name = makeElement(
            "button",
            "gh-snack-name",
            snack.name
        );

        name.type = "button";

        name.onclick = () => {

            openSnackModal(snack.name);
        };

        info.appendChild(name);

        if (snack.kind === "idea") {

            info.appendChild(
                makeElement(
                    "small",
                    "gh-snack-tag",
                    "일반 간식"
                )
            );
        }

        const favorite = makeElement(
            "button",
            "gh-fav-star" + (isFav ? " on" : ""),
            isFav ? "⭐" : "☆"
        );

        favorite.type = "button";

        favorite.setAttribute(
            "aria-label",
            isFav ? "즐겨찾기 제거" : "즐겨찾기 추가"
        );

        favorite.setAttribute(
            "aria-pressed",
            String(isFav)
        );

        favorite.onclick = () => {

            addFavorite(snack.name);
        };

        li.append(info, favorite);

        fragment.appendChild(li);
    });

    list.appendChild(fragment);
}


/* ========================================
   16. RANDOM PICK
======================================== */

function resetResult() {

    if ($("result")) {

        $("result").textContent =
            "어떤 간식을 먹을까요?";
    }
}


function pickRandom() {

    const items = getFilteredSnacks();

    if (!items.length) {

        return alert("추천할 수 있는 간식이 없습니다.");
    }

    const picked =
        items[Math.floor(Math.random() * items.length)];

    const result = $("result");

    result.replaceChildren();

    const label = makeElement(
        "div",
        "gh-result-label",
        "🍪 오늘의 추천!"
    );

    const name = makeElement(
        "button",
        "gh-result-name",
        picked.name
    );

    name.type = "button";

    name.onclick = () => {

        openSnackModal(picked.name);
    };

    const note = makeElement(
        "small",
        "gh-result-note",
        "알레르기 안전을 보장하지 않습니다. 제품 표시를 확인하세요."
    );

    result.append(label, name, note);
}


/* ========================================
   17. FAVORITES
======================================== */

function toggleFavorites() {

    if (!currentUser) {

        openModal("login");

        return;
    }

    showFavOnly = !showFavOnly;

    $("fav-toggle-btn").textContent =
        showFavOnly
            ? "전체 간식 보기"
            : "⭐ 즐겨찾기";

    resetResult();

    renderSnacks();
}


async function addFavorite(name) {

    if (!currentUser) {

        openModal("login");

        return;
    }

    if (!_supabase || favoriteSaving) {

        return;
    }

    favoriteSaving = true;

    const previous =
        Array.isArray(currentUser.favorites)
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

        console.error(error);

        alert("즐겨찾기 저장 실패");

    } finally {

        favoriteSaving = false;

        renderSnacks();
    }
}


/* ========================================
   18. CATEGORY
======================================== */

function setCategory(cat, event) {

    currentCategory = cat;

    document.querySelectorAll(".gh-tab-btn")
        .forEach(button => {

            button.classList.remove("active");

        });

    if (event && event.currentTarget) {

        event.currentTarget.classList.add("active");
    }

    resetResult();

    renderSnacks();
}


/* ========================================
   19. SNACK DETAILS
======================================== */

function openSnackModal(name) {

    const snack = getSnacks().find(
        item => item.name === name
    );

    if (!snack) return;

    activeSnackName = name;

    $("detail-snack-name").textContent = name;

    const info = $("detail-snack-allergies");

    info.replaceChildren();

    if (
        Array.isArray(snack.allergies) &&
        snack.allergies.length
    ) {

        info.appendChild(
            makeElement(
                "p",
                "",
                "등록된 알레르기 성분"
            )
        );

        const chips = makeElement(
            "div",
            "gh-chips"
        );

        snack.allergies.forEach(allergy => {

            chips.appendChild(
                createAllergyChip(allergy, true, false)
            );
        });

        info.appendChild(chips);

    } else {

        info.appendChild(
            makeElement(
                "p",
                "",
                "⚠️ 알레르기 정보 미확인"
            )
        );
    }

    if (snack.kind === "idea") {

        info.appendChild(
            makeElement(
                "p",
                "",
                "특정 브랜드 제품이 아닌 일반 간식입니다."
            )
        );
    }

    info.appendChild(
        makeElement(
            "p",
            "gh-allergy-note",
            "알레르기 정보는 검증되지 않은 참고 자료입니다. 제품 포장의 원재료 및 교차 혼입 표시를 확인하세요."
        )
    );

    showModal("snack-detail-modal");
}


/* ========================================
   20. LOGOUT
======================================== */

function logout() {

    localStorage.removeItem("snackUser");

    currentUser = null;

    showFavOnly = false;

    $("fav-toggle-btn").textContent =
        "⭐ 즐겨찾기";

    closeModal();

    closeSnackModal();

    resetResult();

    updateUI();
}


/* ========================================
   21. MODAL EVENTS
======================================== */

function initModalEvents() {

    ["auth-modal", "snack-detail-modal"]
        .forEach(id => {

            const modal = $(id);

            if (!modal) return;

            modal.addEventListener("click", event => {

                if (event.target === modal) {

                    hideModal(id);
                }
            });
        });

    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            closeSnackModal();

            closeModal();
        }
    });

    $("login-pw").addEventListener("keydown", event => {

        if (event.key === "Enter") {

            handleLogin();
        }
    });

    $("signup-pw").addEventListener("keydown", event => {

        if (event.key === "Enter") {

            handleSignup();
        }
    });
}


/* ========================================
   22. INIT
======================================== */

document.addEventListener("DOMContentLoaded", async () => {

    initSearch();

    initModalEvents();

    renderSnacks();

    try {

        const saved = localStorage.getItem("snackUser");

        if (saved && _supabase) {

            const { data, error } = await _supabase
                .from('users')
                .select('*')
                .eq('name', saved)
                .maybeSingle();

            if (data && !error) {

                currentUser = data;

                updateUI();

            } else if (!error) {

                localStorage.removeItem("snackUser");
            }
        }

    } catch (error) {

        console.error(
            "사용자 정보 복구 실패",
            error
        );
    }

    console.log(
        "🍪 Snack Chooser Ready:",
        getSnacks().length,
        "개 간식"
    );
});

/* ========================================
   SVG 아이콘 및 UI 개선
======================================== */

const UI_ICONS = {

    star: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="1.8"
             stroke-linecap="round"
             stroke-linejoin="round">
            <path d="m12 3 2.8 5.7 6.2.9
                     -4.5 4.4 1.1 6.2
                     -5.6-2.9-5.6 2.9
                     1.1-6.2L3 9.6l6.2-.9Z"/>
        </svg>
    `,

    starFilled: `
        <svg viewBox="0 0 24 24"
             fill="#FFBD2E"
             stroke="#E9A514"
             stroke-width="1.5"
             stroke-linejoin="round">
            <path d="m12 3 2.8 5.7 6.2.9
                     -4.5 4.4 1.1 6.2
                     -5.6-2.9-5.6 2.9
                     1.1-6.2L3 9.6l6.2-.9Z"/>
        </svg>
    `,

    close: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2.5"
             stroke-linecap="round">
            <path d="M6 6L18 18M18 6L6 18"/>
        </svg>
    `,

    check: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2.8"
             stroke-linecap="round"
             stroke-linejoin="round">
            <path d="m5 12 4 4L19 6"/>
        </svg>
    `,

    search: `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round">
            <circle cx="10.5" cy="10.5" r="6.5"/>
            <path d="m16 16 5 5"/>
        </svg>
    `
};


/* 즐겨찾기 아이콘 변경 */

function refreshFavoriteIcons() {

    document.querySelectorAll(".gh-fav-star")
        .forEach(button => {

            const selected =
                button.classList.contains("on");

            button.innerHTML = selected
                ? UI_ICONS.starFilled
                : UI_ICONS.star;

        });
}


/* 팝업 닫기 버튼 변경 */

function refreshCloseIcons() {

    document.querySelectorAll(".gh-modal-close")
        .forEach(button => {

            button.innerHTML = UI_ICONS.close;

            button.setAttribute("aria-label", "닫기");

            button.type = "button";

        });
}


/* 알레르기 체크 표시 변경 */

function refreshCheckIcons() {

    document.querySelectorAll(".allergy-check")
        .forEach(element => {

            element.innerHTML = UI_ICONS.check;

        });
}


/* 기존 간식 렌더링 기능 유지 */

const originalRenderSnacks = renderSnacks;

renderSnacks = function (...args) {

    const result = originalRenderSnacks.apply(this, args);

    refreshFavoriteIcons();

    return result;
};


/* 기존 알레르기 렌더링 기능 유지 */

const originalRenderSignupAllergies =
    renderSignupAllergies;

renderSignupAllergies = function (...args) {

    const result =
        originalRenderSignupAllergies.apply(this, args);

    refreshCheckIcons();

    return result;
};


/* 즐겨찾기 목록 버튼 */

function refreshFavoriteToggle() {

    const button =
        document.getElementById("fav-toggle-btn");

    if (!button) return;

    const icon = showFavOnly
        ? UI_ICONS.starFilled
        : UI_ICONS.star;

    const text = showFavOnly
        ? "전체 간식 보기"
        : "즐겨찾기";

    button.innerHTML = `
        ${icon}
        <span>${text}</span>
    `;
}


const originalToggleFavorites = toggleFavorites;

toggleFavorites = function (...args) {

    const result =
        originalToggleFavorites.apply(this, args);

    refreshFavoriteToggle();

    return result;
};


const originalLogout = logout;

logout = function (...args) {

    const result = originalLogout.apply(this, args);

    refreshFavoriteToggle();

    return result;
};


/* 검색창에 SVG 아이콘 추가 */

function improveSearchUI() {

    const input =
        document.getElementById("snack-search");

    if (!input) return;

    if (input.parentElement.classList.contains(
        "gh-search-field"
    )) return;

    const wrapper = document.createElement("div");

    wrapper.className = "gh-search-field";

    const icon = document.createElement("span");

    icon.className = "gh-search-icon";
    icon.innerHTML = UI_ICONS.search;

    input.parentNode.insertBefore(wrapper, input);

    wrapper.append(icon, input);
}


/* 초기 실행 */

function initImprovedUI() {

    refreshCloseIcons();
    refreshFavoriteIcons();
    refreshCheckIcons();
    refreshFavoriteToggle();
    improveSearchUI();
}

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initImprovedUI
    );

} else {

    initImprovedUI();
}

/* ==========================================
   HEADER SEARCH
   기존 검색 기능을 상단 헤더로 이동
========================================== */

function initHeaderSearch() {

    const input = document.getElementById("snack-search");
    const count = document.getElementById("snack-count");
    const nav = document.querySelector(".gh-nav-inner");
    const auth = document.getElementById("auth-menu");

    if (!input || !nav || !auth) return;

    if (document.getElementById("header-search")) return;

    const oldWrap = input.closest(".gh-search-wrap");

    const searchField = input.closest(".gh-search-field");

    const headerSearch = document.createElement("div");

    headerSearch.id = "header-search";
    headerSearch.className = "gh-header-search";

    const searchBox = document.createElement("div");

    searchBox.className = "gh-header-search-box";

    /* 기존 검색창 및 이벤트 유지 */

    input.placeholder = "간식 검색";

    /* 기존 검색 아이콘 대신 새 SVG 사용 */

    const icon = document.createElement("span");

    icon.className = "gh-header-search-icon";

    icon.innerHTML = `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round">
            <circle cx="10.5" cy="10.5" r="6.5"/>
            <path d="M16 16L21 21"/>
        </svg>
    `;

    searchBox.append(icon, input);

    /* 모바일 검색 버튼 */

    const toggle = document.createElement("button");

    toggle.type = "button";
    toggle.className = "gh-search-toggle";

    toggle.setAttribute("aria-label", "간식 검색");
    toggle.setAttribute("aria-expanded", "false");

    toggle.innerHTML = `
        <svg viewBox="0 0 24 24"
             fill="none"
             stroke="currentColor"
             stroke-width="2"
             stroke-linecap="round">
            <circle cx="10.5" cy="10.5" r="6.5"/>
            <path d="M16 16L21 21"/>
        </svg>
    `;

    headerSearch.append(toggle, searchBox);

    /* 로그인 버튼 왼쪽에 배치 */

    nav.insertBefore(headerSearch, auth);

    /* 기존 검색창 영역 정리 */

    if (searchField) {
        searchField.remove();
    }

    if (oldWrap) {

        if (count) {
            oldWrap.replaceChildren(count);
        } else {
            oldWrap.remove();
        }
    }

    /* 모바일 검색창 열기 / 닫기 */

    function closeSearch() {

        headerSearch.classList.remove("expanded");

        toggle.setAttribute(
            "aria-expanded",
            "false"
        );
    }

    toggle.addEventListener("click", () => {

        const expanded =
            headerSearch.classList.toggle("expanded");

        toggle.setAttribute(
            "aria-expanded",
            String(expanded)
        );

        if (expanded) {
            input.focus();
        }
    });

    /* 엔터를 누르면 검색 결과로 이동 */

    input.addEventListener("keydown", event => {

        if (event.key === "Enter") {

            closeSearch();

            input.blur();

            document
                .getElementById("snack-list")
                ?.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
        }

        if (event.key === "Escape") {

            closeSearch();

            input.blur();
        }
    });

    /* 바깥쪽 클릭 시 닫기 */

    document.addEventListener("click", event => {

        if (!headerSearch.contains(event.target)) {
            closeSearch();
        }
    });
}


/* 초기 실행 */

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initHeaderSearch
    );

} else {

    initHeaderSearch();
}
