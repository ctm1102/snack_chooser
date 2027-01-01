
/* Supabase */
const SUPABASE_URL = 'https://tpbtjnqexwubctkurpqp.supabase.co';
const SUPABASE_KEY = 'sb_publishable_ShRhGoTEr207ESTQdghLBQ_ebkwaw1D';

const _supabase = window.supabase
    ? window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY)
    : null;

/* State */
let currentUser = null;
let sessionToken = null;
let selectedAccountAllergies = [];
let accountSaving = false;
let currentCategory = "all";
let showFavOnly = false;
let activeSnackName = null;
let selectedSignupAllergies = [];
let searchQuery = "";
let favoriteSaving = false;
let authLoading = false;

/* Helpers */
const $ = id => document.getElementById(id);

function getSnacks() {
    return typeof snackNames !== "undefined" &&
        Array.isArray(snackNames) ? snackNames : [];
}

function canonicalSnackName(name) {
    return typeof snackAliases !== "undefined" && Object.prototype.hasOwnProperty.call(snackAliases,name) ? snackAliases[name] : name;
}
function getAllergyTypes() {
    return typeof allergyTypes !== "undefined" &&
        Array.isArray(allergyTypes) ? allergyTypes : [];
}

function makeElement(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
}

/* SVG Icons */
const UI_ICONS = {
    star: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true">
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>
    </svg>`,

    starFilled: `<svg viewBox="0 0 24 24" fill="#FFBD2E" stroke="#E9A514" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">
        <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-2.9-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>
    </svg>`,

    close: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M6 6L18 18M18 6L6 18"/>
    </svg>`,

    check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="m5 12 4 4L19 6"/>
    </svg>`,

    search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5"/>
        <path d="M16 16L21 21"/>
    </svg>`
};

/* Microsoft Fluent Emoji */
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
        ALLERGY_ICONS[name] || ["Warning", "⚠️"];

    const filename = folder.toLowerCase().replace(/ /g, "_");
    const img = makeElement("img", "allergy-icon");

    img.alt = "";
    img.draggable = false;

    img.onerror = () => {
        img.replaceWith(
            makeElement("span", "allergy-icon-fallback", fallback)
        );
    };

    img.src =
        "https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/" +
        encodeURIComponent(folder) +
        "/3D/" + filename + "_3d.png";

    return img;
}

/* Allergy Chips */
function createAllergyChip(name, selected, interactive, onToggle = toggleSignupAllergy) {
    const chip = makeElement(
        interactive ? "button" : "span",
        "gh-chip allergy-chip" + (selected ? " active" : "")
    );

    if (interactive) {
        chip.type = "button";
        chip.setAttribute("aria-pressed", String(selected));
        chip.onclick = () => onToggle(name);
    }

    chip.append(
        getAllergyIcon(name),
        makeElement("span", "", name)
    );

    if (selected && interactive) {
        const check = makeElement("span", "allergy-check");
        check.innerHTML = UI_ICONS.check;
        chip.appendChild(check);
    }

    return chip;
}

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

    const count = $("allergy-selected-count");
    if (count) {
        count.textContent = `${selectedSignupAllergies.length}개 선택됨`;
    }
}

function toggleSignupAllergy(name) {
    const container = $("signup-allergy-list");
    const scrollPosition = container?.scrollTop || 0;

    selectedSignupAllergies = selectedSignupAllergies.includes(name)
        ? selectedSignupAllergies.filter(a => a !== name)
        : [...selectedSignupAllergies, name];

    renderSignupAllergies();

    if (container) container.scrollTop = scrollPosition;
}

/* Modal */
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
    if (modal) modal.style.display = "none";

    const anyOpen = [...document.querySelectorAll(".gh-modal")]
        .some(el => el.style.display === "flex");

    if (!anyOpen) document.body.classList.remove("modal-open");
}

function openModal(type) {
    const login = type === "login";

    $("login-form").style.display = login ? "block" : "none";
    $("signup-form").style.display = login ? "none" : "block";
    $("modal-title").textContent = login ? "로그인" : "회원가입";

    if (!login) renderSignupAllergies();

    showModal("auth-modal");
}

function closeModal() {
    hideModal("auth-modal");
}

function closeSnackModal() {
    hideModal("snack-detail-modal");
}

/* Account API — server-verified sessions, no password hashes in the browser. */
async function accountRequest(action, input = {}) {
    if (!_supabase) throw new Error("서버 연결을 확인하세요.");
    const { data, error } = await _supabase.rpc("snack_account", {
        p_action: action, p_input: input
    });
    if (error) throw new Error("서버 연결 오류. 잠시 후 다시 시도하세요.");
    if (data?.expired) {
        clearSession();
        throw new Error(data.error);
    }
    if (!data || data.error) throw new Error(data?.error || "요청 처리 실패");
    return data;
}
function setAuthLoading(value) {
    authLoading = value;
    document.querySelectorAll("#auth-modal .gh-btn-submit").forEach(button => button.disabled = value);
}
async function handleSignup() {
    if (authLoading) return;
    const name = $("signup-name").value.trim(), pw = $("signup-pw").value.trim();
    if (!name || pw.length < 8) return alert("이름과 8자 이상의 비밀번호를 입력하세요.");
    setAuthLoading(true);
    try {
        await accountRequest("signup", {name, password:pw, allergies:selectedSignupAllergies});
        selectedSignupAllergies = [];
        $("signup-pw").value = "";
        $("login-name").value = name;
        openModal("login");
        alert("가입 성공! 로그인해주세요.");
    } catch(error) { alert(error.message); }
    finally { setAuthLoading(false); }
}
async function handleLogin() {
    if (authLoading) return;
    const name = $("login-name").value.trim(), pw = $("login-pw").value.trim();
    if (!name || !pw) return alert("이름과 비밀번호를 입력하세요.");
    setAuthLoading(true);
    try {
        const data = await accountRequest("login", {name,password:pw});
        currentUser = data.user;
        sessionToken = data.token;
        localStorage.setItem("snackSession",sessionToken);
        localStorage.removeItem("snackUser");
        $("login-pw").value = "";
        closeModal();
        resetResult();
        updateUI();
    } catch(error) { alert(error.message); }
    finally { setAuthLoading(false); }
}
function renderAccountAllergies() {
    const container = $("account-allergy-list");
    const scroll = container.scrollTop;
    container.replaceChildren();
    [...new Set([...getAllergyTypes(), ...selectedAccountAllergies])].forEach(name => {
        container.append(createAllergyChip(name, selectedAccountAllergies.includes(name), true, value => {
            if (accountSaving) return;
            selectedAccountAllergies = selectedAccountAllergies.includes(value)
                ? selectedAccountAllergies.filter(a=>a!==value) : [...selectedAccountAllergies,value];
            renderAccountAllergies();
        }));
    });
    container.scrollTop=scroll;
    $("account-allergy-count").textContent=selectedAccountAllergies.length+"개 선택됨";
}
function openAccountModal() {
    if (!currentUser) return openModal("login");
    $("account-login").textContent=currentUser.name;
    $("account-nickname").value=currentUser.nickname || currentUser.name;
    selectedAccountAllergies=[...(currentUser.allergies || [])];
    $("account-current-pw").value=$("account-new-pw").value=$("account-confirm-pw").value="";
    $("account-status").textContent="";
    renderAccountAllergies();
    showModal("account-modal");
}
function closeAccountModal() {
    if (accountSaving) return;
    $("account-current-pw").value=$("account-new-pw").value=$("account-confirm-pw").value="";
    hideModal("account-modal");
}
async function saveAccount(event) {
    event?.preventDefault();
    if (accountSaving || !currentUser) return;
    const nickname=$("account-nickname").value.trim();
    const password=$("account-current-pw").value.trim();
    const new_password=$("account-new-pw").value.trim();
    const confirm=$("account-confirm-pw").value.trim();
    const status=$("account-status");
    if (!nickname || !password) {status.textContent="닉네임과 현재 비밀번호를 입력하세요.";return;}
    if (new_password!==confirm || (new_password && new_password.length<8)) {status.textContent="새 비밀번호는 8자 이상이며 확인 입력과 일치해야 합니다.";return;}
    accountSaving=true;
    const button=$("account-save");
    button.disabled=true;
    status.textContent="저장 중…";
    try {
        const data=await accountRequest("update",{token:sessionToken,nickname,password,new_password,allergies:selectedAccountAllergies});
        currentUser=data.user;
        resetResult();
        updateUI();
        $("account-current-pw").value=$("account-new-pw").value=$("account-confirm-pw").value="";
        status.textContent="변경사항을 저장했어요.";
        selectedAccountAllergies=[...currentUser.allergies];
    } catch(error) {status.textContent=error.message;}
    finally {accountSaving=false;button.disabled=false;}
}

/* User Interface */

function updateUI() {
    $("auth-menu").style.display = currentUser ? "none" : "flex";
    $("user-menu").style.display = currentUser ? "flex" : "none";
    $("user-section").style.display = currentUser ? "block" : "none";

    if (currentUser) {
        $("header-user-name").textContent = `${currentUser.nickname || currentUser.name}님`;
        $("welcome-msg").textContent =
            `${currentUser.nickname || currentUser.name}님, 오늘 뭐 먹을까요?`;

        const container = $("allergy-list");
        const allergies = Array.isArray(currentUser.allergies)
            ? currentUser.allergies : [];

        container.replaceChildren();

        if (!allergies.length) {
            container.textContent = "선택한 알레르기가 없습니다.";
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

/* Header Search */
function initSearch() {
    if ($("snack-search")) return;

    const nav = document.querySelector(".gh-nav-inner");
    const auth = $("auth-menu");
    const list = $("snack-list");

    if (!nav || !auth || !list) return;

    const headerSearch = makeElement("div", "gh-header-search");
    headerSearch.id = "header-search";

    const searchBox = makeElement("div", "gh-header-search-box");

    const input = makeElement("input", "gh-input");
    input.type = "search";
    input.id = "snack-search";
    input.placeholder = "간식 검색";
    input.setAttribute("aria-label", "간식 이름 검색");

    const icon = makeElement("span", "gh-header-search-icon");
    icon.innerHTML = UI_ICONS.search;

    const toggle = makeElement("button", "gh-search-toggle");
    toggle.type = "button";
    toggle.innerHTML = UI_ICONS.search;
    toggle.setAttribute("aria-label", "간식 검색");
    toggle.setAttribute("aria-expanded", "false");

    searchBox.append(icon, input);
    headerSearch.append(toggle, searchBox);
    nav.insertBefore(headerSearch, auth);

    const wrap = makeElement("div", "gh-search-wrap");
    const count = makeElement("div", "gh-snack-count");
    count.id = "snack-count";

    wrap.appendChild(count);
    list.parentNode.insertBefore(wrap, list);

    input.addEventListener("input", event => {
        searchQuery = event.target.value.trim().toLowerCase();
        resetResult();
        renderSnacks();
    });

    function closeSearch() {
        headerSearch.classList.remove("expanded");
        toggle.setAttribute("aria-expanded", "false");
    }

    toggle.addEventListener("click", () => {
        const expanded = headerSearch.classList.toggle("expanded");
        toggle.setAttribute("aria-expanded", String(expanded));

        if (expanded) input.focus();
    });

    input.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            closeSearch();
            input.blur();
            list.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });
        }

        if (event.key === "Escape") {
            closeSearch();
            input.blur();
        }
    });

    document.addEventListener("click", event => {
        if (!headerSearch.contains(event.target)) closeSearch();
    });
}

/* Filter */
function getFilteredSnacks() {
    const allergies = Array.isArray(currentUser?.allergies)
        ? currentUser.allergies : [];

    const favorites = new Set(
        Array.isArray(currentUser?.favorites)
            ? currentUser.favorites.map(canonicalSnackName) : []
    );

    return getSnacks().filter(snack => {
        if (!snack || typeof snack.name !== "string") return false;

        if (allergies.length) {
            if (!Array.isArray(snack.allergies) ||
                !snack.allergies.length) return false;

            if (allergies.some(a => snack.allergies.includes(a)))
                return false;
        }

        if (currentCategory === "popular") {
            if (!snack.popular) return false;
        } else if (currentCategory !== "all" && snack.cat !== currentCategory) return false;

        if (showFavOnly && !favorites.has(snack.name))
            return false;

        if (searchQuery &&
            !snack.name.toLowerCase().includes(searchQuery))
            return false;

        return true;
    });
}

/* Snack List */
function renderSnacks() {
    const list = $("snack-list");
    if (!list) return;

    list.replaceChildren();

    if (typeof snackNames === "undefined") {
        list.appendChild(
            makeElement(
                "li", "gh-empty",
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
            makeElement("li", "gh-empty", "조건에 맞는 간식이 없습니다.")
        );
        return;
    }

    const fragment = document.createDocumentFragment();

    const favorites = new Set(
        Array.isArray(currentUser?.favorites)
            ? currentUser.favorites.map(canonicalSnackName) : []
    );

    filtered.forEach(snack => {
        const isFav = favorites.has(snack.name);
        const li = makeElement("li", "gh-snack-item");
        const info = makeElement("div", "gh-snack-info");

        const name = makeElement("button", "gh-snack-name", snack.name);
        name.type = "button";
        name.onclick = () => openSnackModal(snack.name);
        info.appendChild(name);

        if (snack.kind === "idea") {
            info.appendChild(
                makeElement("small", "gh-snack-tag", "일반 간식")
            );
        }

        const favorite = makeElement(
            "button",
            "gh-fav-star" + (isFav ? " on" : "")
        );

        favorite.type = "button";
        favorite.innerHTML = isFav ? UI_ICONS.starFilled : UI_ICONS.star;

        favorite.setAttribute(
            "aria-label",
            isFav ? "즐겨찾기 제거" : "즐겨찾기 추가"
        );

        favorite.setAttribute("aria-pressed", String(isFav));
        favorite.onclick = () => addFavorite(snack.name);

        li.append(info, favorite);
        fragment.appendChild(li);
    });

    list.appendChild(fragment);
}

/* Random Pick */
function resetResult() {
    $("result").textContent = "어떤 간식을 먹을까요?";
}

function pickRandom() {
    const items = getFilteredSnacks();

    if (!items.length)
        return alert("추천할 수 있는 간식이 없습니다.");

    const picked = items[Math.floor(Math.random() * items.length)];
    const result = $("result");

    const label = makeElement("div", "gh-result-label", "🍪 오늘의 추천!");
    const name = makeElement("button", "gh-result-name", picked.name);

    name.type = "button";
    name.onclick = () => openSnackModal(picked.name);

    const note = makeElement(
        "small",
        "gh-result-note",
        "알레르기 안전을 보장하지 않습니다. 제품 표시를 확인하세요."
    );

    result.replaceChildren(label, name, note);
}

/* Favorites */
function refreshFavoriteToggle() {
    const button = $("fav-toggle-btn");
    if (!button) return;

    button.innerHTML = showFavOnly
        ? UI_ICONS.starFilled + "<span>전체 간식 보기</span>"
        : UI_ICONS.star + "<span>즐겨찾기</span>";
}

function toggleFavorites() {
    if (!currentUser) return openModal("login");

    showFavOnly = !showFavOnly;

    refreshFavoriteToggle();
    resetResult();
    renderSnacks();
}

async function addFavorite(name) {
    if (!currentUser) return openModal("login");
    if (!_supabase || favoriteSaving) return;

    favoriteSaving = true;

    const user = currentUser;

    const previous = Array.isArray(user.favorites)
        ? [...user.favorites] : [];

    user.favorites = previous.some(item => canonicalSnackName(item) === name)
        ? previous.filter(item => canonicalSnackName(item) !== name)
        : [...previous, name];

    renderSnacks();

    try {
        await accountRequest("favorites",{token:sessionToken,favorites:user.favorites});

    } catch (error) {
        user.favorites = previous;
        console.error(error);
        alert("즐겨찾기 저장 실패");
    } finally {
        favoriteSaving = false;
        renderSnacks();
    }
}

/* Category */
function setCategory(cat, event) {
    currentCategory = cat;

    document.querySelectorAll(".gh-tab-btn")
        .forEach(button => button.classList.remove("active"));

    event?.currentTarget?.classList.add("active");

    resetResult();
    renderSnacks();
}

/* Snack Details */
function openSnackModal(name) {
    const snack = getSnacks().find(item => item.name === name);
    if (!snack) return;

    activeSnackName = name;
    $("detail-snack-name").textContent = name;

    const info = $("detail-snack-allergies");
    info.replaceChildren();

    if (Array.isArray(snack.allergies) && snack.allergies.length) {
        info.appendChild(
            makeElement("p", "", "등록된 알레르기 성분")
        );

        const chips = makeElement("div", "gh-chips");

        snack.allergies.forEach(allergy => {
            chips.appendChild(
                createAllergyChip(allergy, true, false)
            );
        });

        info.appendChild(chips);
    } else {
        info.appendChild(
            makeElement("p", "", "⚠️ 알레르기 정보 미확인")
        );
    }

    if (snack.kind === "idea") {
        info.appendChild(
            makeElement("p", "", "특정 브랜드 제품이 아닌 일반 간식입니다.")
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

/* Logout */
function clearSession() {
    localStorage.removeItem("snackUser");
    localStorage.removeItem("snackSession");
    sessionToken = null;

    currentUser = null;
    showFavOnly = false;

    closeModal();
    closeSnackModal();
    hideModal("account-modal");
    resetResult();
    refreshFavoriteToggle();
    updateUI();
}

async function logout() {
    const token=sessionToken;
    clearSession();
    if(token) try {await accountRequest("logout",{token});} catch {}
}

/* Modal Events */
function initModalEvents() {
    ["auth-modal", "snack-detail-modal", "account-modal"].forEach(id => {
        const modal = $(id);
        if (!modal) return;

        modal.addEventListener("click", event => {
            if (event.target === modal) id === "account-modal" ? closeAccountModal() : hideModal(id);
        });
    });

    document.querySelectorAll(".gh-modal-close").forEach(button => {
        button.innerHTML = UI_ICONS.close;
        button.setAttribute("aria-label", "닫기");
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            closeSnackModal();
            closeModal();
            closeAccountModal();
        }
    });

    $("login-pw")?.addEventListener("keydown", event => {
        if (event.key === "Enter") handleLogin();
    });

    $("signup-pw")?.addEventListener("keydown", event => {
        if (event.key === "Enter") handleSignup();
    });
}

/* Theme preference */
function initTheme() {
    const nav = document.querySelector(".gh-nav-inner");
    const auth = $("auth-menu");
    if (!nav || !auth) return;
    const media = matchMedia("(prefers-color-scheme: dark)");
    let mode = "light";
    try {
        const saved = localStorage.getItem("snackTheme");
        if (["light","dark","system"].includes(saved)) mode = saved;
    } catch {}
    const wrap = makeElement("div","gh-theme-wrap");
    const trigger = makeElement("button","gh-theme-button");
    trigger.type = "button";
    trigger.setAttribute("aria-label","화면 테마");
    trigger.setAttribute("aria-expanded","false");
    const menu = makeElement("div","gh-popover");
    menu.hidden = true;
    const icons = {
        light: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
        dark: '<path d="M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z"/>',
        system: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8"/>'
    };
    const buttons = {};
    function close() { menu.hidden = true; trigger.setAttribute("aria-expanded","false"); }
    function apply() {
        document.body.classList.toggle("dark",mode === "dark" || (mode === "system" && media.matches));
        trigger.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'+icons[mode]+'</svg>';
        Object.entries(buttons).forEach(([key,b])=>b.setAttribute("aria-pressed",String(key===mode)));
    }
    [["light","라이트"],["dark","다크"],["system","시스템 설정"]].forEach(([key,label])=>{
        const button = makeElement("button","",label);
        button.type = "button";
        button.onclick = () => {
            mode = key;
            try { localStorage.setItem("snackTheme",mode); } catch {}
            apply(); close(); trigger.focus();
        };
        buttons[key] = button;
        menu.append(button);
    });
    trigger.onclick = () => { menu.hidden = !menu.hidden; trigger.setAttribute("aria-expanded",String(!menu.hidden)); };
    document.addEventListener("click",e=>{if(!wrap.contains(e.target))close();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){close();trigger.focus();}});
    media.addEventListener("change",()=>{if(mode==="system")apply();});
    wrap.append(trigger,menu);
    nav.insertBefore(wrap,auth);
    apply();
}

/* Account menu */
function initAccountMenu() {
    const host = $("user-menu");
    const name = $("header-user-name");
    if (!host || !name) return;
    const wrap = makeElement("div","gh-account-wrap");
    const trigger = makeElement("button","gh-account-trigger");
    trigger.type = "button";
    trigger.setAttribute("aria-label","계정 메뉴");
    trigger.setAttribute("aria-expanded","false");
    const avatar = makeElement("img","gh-avatar");
    avatar.src = "IMG_8701.png";
    avatar.alt = "";
    const arrow = makeElement("span");
    arrow.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
    const menu = makeElement("div","gh-popover");
    menu.hidden = true;
    function close(){menu.hidden=true;trigger.setAttribute("aria-expanded","false");}
    function add(label,fn,danger=false){
        const b=makeElement("button",danger?"gh-danger":"",label);
        b.type="button";
        b.onclick=()=>{close();fn();};
        menu.append(b);
    }
    add("계정 정보",openAccountModal);
    menu.append(document.createElement("hr"));
    add("로그아웃",logout,true);
    trigger.append(avatar,name,arrow);
    wrap.append(trigger,menu);
    host.replaceChildren(wrap);
    trigger.onclick=()=>{menu.hidden=!menu.hidden;trigger.setAttribute("aria-expanded",String(!menu.hidden));};
    document.addEventListener("click",e=>{if(!wrap.contains(e.target))close();});
    document.addEventListener("keydown",e=>{if(e.key==="Escape"&&!menu.hidden){close();trigger.focus();}});
}

/* Initialize */
document.addEventListener("DOMContentLoaded", async () => {
    initSearch();
    initTheme();
    initAccountMenu();
    initModalEvents();
    refreshFavoriteToggle();
    renderSnacks();

    try {
        localStorage.removeItem("snackUser");
        const saved=localStorage.getItem("snackSession");
        if(saved && _supabase) {
            const data=await accountRequest("profile",{token:saved});
            sessionToken=saved;
            currentUser=data.user;
            updateUI();
        }
    } catch (error) {
        console.error("사용자 정보 복구 실패", error);
    }

    console.log(
        "🍪 Snack Chooser Ready:",
        getSnacks().length,
        "개 간식"
    );
});
