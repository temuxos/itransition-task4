import { faker } from "https://cdn.jsdelivr.net/npm/@faker-js/faker@9.3.0/+esm";

// Order matters: every move beats the moves that follow it, so Rock > Scissors > Paper > Rock.
let moves = ["Rock", "Scissors", "Paper"];
let gameId = null;
let draft = [];

const icons = ["gem", "scissors", "file-earmark", "fire", "droplet", "lightning", "tree", "moon", "sun", "snow"];
const element = id => document.getElementById(id);

function showError(message) {
    element("error").textContent = message;
    element("error").classList.toggle("d-none", !message);
}

async function request(url, body) {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error ?? "Something went wrong. Please try again.");
    }
    return data;
}

function renderMoves(disabled) {
    const container = element("moves");
    container.replaceChildren(...moves.map((name, index) => {
        const button = document.createElement("button");
        button.className = "move-card btn";
        button.disabled = disabled;
        button.title = `Play ${name}`;
        const icon = document.createElement("i");
        icon.className = `bi bi-${icons[index % icons.length]}`;
        const label = document.createElement("span");
        label.textContent = name;
        button.append(icon, label);
        button.addEventListener("click", () => play(index));
        return button;
    }));
    element("moveCount").textContent = `${moves.length} moves`;
}

async function startGame() {
    showError("");
    element("result").classList.add("d-none");
    element("verifyResult").classList.add("d-none");
    element("hmac").textContent = "…";
    renderMoves(true);
    try {
        const data = await request("/api/games", { moves });
        gameId = data.id;
        element("hmac").textContent = data.hmac;
        renderMoves(false);
    } catch (error) {
        showError(error.message);
    }
}

async function play(index) {
    renderMoves(true);
    try {
        const data = await request(`/api/games/${gameId}/move`, { move: index });
        element("playerMove").textContent = data.playerMove;
        element("computerMove").textContent = data.computerMove;
        const outcome = element("outcome");
        outcome.className = `outcome text-center mb-3 ${data.outcome}`;
        outcome.textContent = { win: "You win!", lose: "You lose", draw: "Draw" }[data.outcome];
        element("key").textContent = data.key;
        element("result").classList.remove("d-none");
        element("result").scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        showError(error.message);
    }
}

// Recomputes HMAC-SHA256(key, computer move) in the browser and compares it with the value shown before the move.
async function verify() {
    const keyBytes = Uint8Array.from(element("key").textContent.match(/../g), pair => parseInt(pair, 16));
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(element("computerMove").textContent));
    const actual = [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    const matches = actual === element("hmac").textContent;
    const box = element("verifyResult");
    box.className = `mt-3 alert ${matches ? "alert-success" : "alert-danger"}`;
    box.textContent = matches
        ? `HMAC matches (${actual}). The computer chose "${element("computerMove").textContent}" before your move.`
        : `HMAC does not match (${actual}).`;
}

function generateName(taken) {
    const sources = [
        () => faker.science.chemicalElement().name,
        () => faker.animal.type(),
        () => faker.word.noun(),
        () => faker.color.human()
    ];
    for (let attempt = 0; attempt < 50; attempt++) {
        const raw = faker.helpers.arrayElement(sources)();
        const name = raw.charAt(0).toUpperCase() + raw.slice(1);
        if (!taken.some(existing => existing.toLowerCase() === name.toLowerCase())) {
            return name;
        }
    }
    return faker.string.alpha({ length: 6, casing: "upper" });
}

function renderDraft() {
    const list = element("moveList");
    list.replaceChildren(...draft.map((name, index) => {
        const item = document.createElement("li");
        item.className = "list-group-item d-flex align-items-center gap-2";
        const handle = document.createElement("i");
        handle.className = "bi bi-grip-vertical drag-handle";
        handle.title = "Drag to reorder";
        const input = document.createElement("input");
        input.className = "form-control form-control-sm";
        input.value = name;
        input.setAttribute("aria-label", `Move ${index + 1}`);
        input.addEventListener("input", () => {
            draft[index] = input.value;
            validateDraft();
        });
        const remove = document.createElement("button");
        remove.className = "btn btn-sm btn-outline-danger";
        remove.title = "Remove move";
        remove.innerHTML = '<i class="bi bi-trash"></i>';
        remove.addEventListener("click", () => {
            draft.splice(index, 1);
            renderDraft();
        });
        item.append(handle, input, remove);
        return item;
    }));
    validateDraft();
}

function validateDraft() {
    const names = draft.map(name => name.trim());
    let message = "";
    if (names.length < 3 || names.length % 2 === 0) {
        message = "Use an odd number of moves, at least 3.";
    } else if (names.some(name => !name)) {
        message = "Move names cannot be empty.";
    } else if (new Set(names.map(name => name.toLowerCase())).size !== names.length) {
        message = "Move names must be unique.";
    }
    element("settingsError").textContent = message;
    element("saveButton").disabled = Boolean(message);
}

element("settingsModal").addEventListener("show.bs.modal", () => {
    draft = [...moves];
    renderDraft();
});

element("addButton").addEventListener("click", () => {
    draft.push(generateName(draft));
    renderDraft();
});

element("saveButton").addEventListener("click", () => {
    moves = draft.map(name => name.trim());
    bootstrap.Modal.getInstance(element("settingsModal")).hide();
    startGame();
});

Sortable.create(element("moveList"), {
    handle: ".drag-handle",
    animation: 150,
    onEnd: event => {
        const [moved] = draft.splice(event.oldIndex, 1);
        draft.splice(event.newIndex, 0, moved);
        renderDraft();
    }
});

element("verifyButton").addEventListener("click", verify);
element("againButton").addEventListener("click", startGame);

startGame();
