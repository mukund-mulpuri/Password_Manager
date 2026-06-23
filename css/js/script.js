const storageKey = "passwordManagerEntries";
const themeKey = "passwordManagerTheme";

const passwordForm = document.getElementById("passwordForm");
const websiteInput = document.getElementById("websiteInput");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const saveButton = document.getElementById("saveButton");
const clearButton = document.getElementById("clearButton");
const generateButton = document.getElementById("generateButton");
const generatedPassword = document.getElementById("generatedPassword");
const passwordLength = document.getElementById("passwordLength");
const lengthOutput = document.getElementById("lengthOutput");
const includeNumbers = document.getElementById("includeNumbers");
const includeSymbols = document.getElementById("includeSymbols");
const passwordTableBody = document.getElementById("passwordTableBody");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const themeToggle = document.getElementById("themeToggle");

const characterSets = {
    lowercase: "abcdefghijklmnopqrstuvwxyz",
    uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    numbers: "0123456789",
    symbols: "!@#$%^&*()-_=+[]{};:,.?"
};

let passwordEntries = loadEntries();
let editingId = null;

function loadEntries() {
    try {
        const savedEntries = localStorage.getItem(storageKey);
        return savedEntries ? JSON.parse(savedEntries) : [];
    } catch {
        return [];
    }
}

function saveEntries() {
    localStorage.setItem(storageKey, JSON.stringify(passwordEntries));
}

function loadTheme() {
    const storedTheme = localStorage.getItem(themeKey);
    if (storedTheme === "dark") {
        document.body.classList.add("dark");
        themeToggle.textContent = "Light mode";
        return;
    }

    document.body.classList.remove("dark");
    themeToggle.textContent = "Dark mode";
}

function saveTheme(isDark) {
    localStorage.setItem(themeKey, isDark ? "dark" : "light");
}

function sanitize(value) {
    return value.trim();
}

function createPassword(length, useNumbers, useSymbols) {
    const pool = [characterSets.lowercase, characterSets.uppercase];

    if (useNumbers) {
        pool.push(characterSets.numbers);
    }

    if (useSymbols) {
        pool.push(characterSets.symbols);
    }

    const mergedPool = pool.join("");
    const requiredCharacters = [
        characterSets.lowercase[Math.floor(Math.random() * characterSets.lowercase.length)],
        characterSets.uppercase[Math.floor(Math.random() * characterSets.uppercase.length)]
    ];

    if (useNumbers) {
        requiredCharacters.push(characterSets.numbers[Math.floor(Math.random() * characterSets.numbers.length)]);
    }

    if (useSymbols) {
        requiredCharacters.push(characterSets.symbols[Math.floor(Math.random() * characterSets.symbols.length)]);
    }

    const randomCharacters = Array.from({ length: Math.max(length - requiredCharacters.length, 0) }, () => {
        return mergedPool[Math.floor(Math.random() * mergedPool.length)];
    });

    const passwordCharacters = [...requiredCharacters, ...randomCharacters];

    for (let index = passwordCharacters.length - 1; index > 0; index -= 1) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        [passwordCharacters[index], passwordCharacters[randomIndex]] = [passwordCharacters[randomIndex], passwordCharacters[index]];
    }

    return passwordCharacters.join("");
}

function refreshGeneratorPreview() {
    lengthOutput.textContent = passwordLength.value;
}

function escapeHtml(value) {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function renderPasswords() {
    const query = sanitize(searchInput.value).toLowerCase();

    const filteredEntries = passwordEntries.filter((entry) => {
        const website = entry.website.toLowerCase();
        const username = entry.username.toLowerCase();
        return website.includes(query) || username.includes(query);
    });

    passwordTableBody.innerHTML = "";
    emptyState.hidden = filteredEntries.length > 0;

    filteredEntries.forEach((entry) => {
        const row = document.createElement("tr");

        row.innerHTML = `
            <td>${escapeHtml(entry.website)}</td>
            <td>${escapeHtml(entry.username)}</td>
            <td>
                <span class="masked-password">${escapeHtml(entry.password)}</span>
            </td>
            <td>
                <div class="table-actions">
                    <button class="action-button" type="button" data-action="copy" data-id="${entry.id}">Copy</button>
                    <button class="action-button" type="button" data-action="edit" data-id="${entry.id}">Edit</button>
                    <button class="action-button" type="button" data-action="delete" data-id="${entry.id}">Delete</button>
                </div>
            </td>
        `;

        passwordTableBody.appendChild(row);
    });
}

function resetForm() {
    passwordForm.reset();
    editingId = null;
    saveButton.textContent = "Save Password";
    websiteInput.focus();
}

function fillForm(entry) {
    websiteInput.value = entry.website;
    usernameInput.value = entry.username;
    passwordInput.value = entry.password;
    editingId = entry.id;
    saveButton.textContent = "Update Password";
}

function upsertEntry(entry) {
    const existingIndex = passwordEntries.findIndex((item) => item.id === entry.id);

    if (existingIndex === -1) {
        passwordEntries.unshift(entry);
        return;
    }

    passwordEntries[existingIndex] = entry;
}

async function copyToClipboard(value) {
    try {
        await navigator.clipboard.writeText(value);
    } catch {
        const temporaryInput = document.createElement("textarea");
        temporaryInput.value = value;
        document.body.appendChild(temporaryInput);
        temporaryInput.select();
        document.execCommand("copy");
        temporaryInput.remove();
    }
}

passwordLength.addEventListener("input", refreshGeneratorPreview);

generateButton.addEventListener("click", () => {
    const password = createPassword(
        Number(passwordLength.value),
        includeNumbers.checked,
        includeSymbols.checked
    );

    passwordInput.value = password;
    generatedPassword.textContent = password;
});

passwordForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const website = sanitize(websiteInput.value);
    const username = sanitize(usernameInput.value);
    const password = sanitize(passwordInput.value);

    if (!website || !username || !password) {
        return;
    }

    upsertEntry({
        id: editingId ?? crypto.randomUUID(),
        website,
        username,
        password
    });

    saveEntries();
    searchInput.value = "";
    renderPasswords();
    resetForm();
    generatedPassword.textContent = password;
});

clearButton.addEventListener("click", () => {
    resetForm();
});

searchInput.addEventListener("input", renderPasswords);

themeToggle.addEventListener("click", () => {
    const nextIsDark = !document.body.classList.contains("dark");
    document.body.classList.toggle("dark", nextIsDark);
    themeToggle.textContent = nextIsDark ? "Light mode" : "Dark mode";
    saveTheme(nextIsDark);
});

passwordTableBody.addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");

    if (!button) {
        return;
    }

    const { action, id } = button.dataset;
    const entry = passwordEntries.find((item) => item.id === id);

    if (!entry) {
        return;
    }

    if (action === "copy") {
        await copyToClipboard(entry.password);
        button.textContent = "Copied";
        window.setTimeout(() => {
            button.textContent = "Copy";
        }, 1200);
        return;
    }

    if (action === "edit") {
        fillForm(entry);
        return;
    }

    if (action === "delete") {
        passwordEntries = passwordEntries.filter((item) => item.id !== id);
        saveEntries();
        renderPasswords();

        if (editingId === id) {
            resetForm();
        }
    }
});

refreshGeneratorPreview();
loadTheme();
renderPasswords();