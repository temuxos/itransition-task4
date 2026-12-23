import { faker } from "https://cdn.jsdelivr.net/npm/@faker-js/faker@9.3.0/+esm";

// Every move beats the moves after it: Rock beats Scissors, Scissors beats Paper, Paper beats Rock.
let moves = ["Rock", "Scissors", "Paper"];
const icons = { Rock: "✊", Scissors: "✌️", Paper: "✋" };
let gameId = null;
let draft = [];

const $ = id => document.getElementById(id);

async function post(url, body) {
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.error);
    }
    return data;
}

function showError(text) {
    $("error").textContent = text;
    $("error").classList.toggle("d-none", !text);
}

function showMoves(disabled) {
    $("moves").innerHTML = "";
    moves.forEach((name, index) => {
        const button = document.createElement("button");
        const icon = document.createElement("span");
        icon.textContent = icons[name] ?? "⭐";
        button.className = "move";
        button.append(icon, name);
        button.disabled = disabled;
        button.onclick = () => play(index);
        $("moves").append(button);
    });
}

async function newGame() {
    showError("");
    $("result").classList.add("d-none");
    $("verifyResult").classList.add("d-none");
    showMoves(true);
    try {
        const data = await post("/api/games", { moves });
        gameId = data.id;
        $("hmac").textContent = data.hmac;
        showMoves(false);
    } catch (error) {
        showError(error.message);
    }
}

async function play(index) {
    showMoves(true);
    try {
        const data = await post(`/api/games/${gameId}/move`, { move: index });
        $("playerMove").textContent = data.playerMove;
        $("computerMove").textContent = data.computerMove;
        $("outcome").className = `outcome ${data.outcome}`;
        $("outcome").textContent = { win: "You win!", lose: "You lose!", draw: "Draw!" }[data.outcome];
        $("key").textContent = data.key;
        $("result").classList.remove("d-none");
    } catch (error) {
        showError(error.message);
    }
}

// Calculates HMAC-SHA256(key, computer move) again in the browser and compares it with the HMAC shown before the move.
async function verify() {
    const keyBytes = Uint8Array.from($("key").textContent.match(/../g), hex => parseInt(hex, 16));
    const key = await crypto.subtle.importKey("raw", keyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode($("computerMove").textContent));
    const hmac = [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, "0")).join("").toUpperCase();
    const ok = hmac === $("hmac").textContent;
    $("verifyResult").className = ok ? "text-success" : "text-danger";
    $("verifyResult").textContent = ok ? "HMAC is correct, the computer did not cheat." : "HMAC is wrong!";
}

function randomName() {
    let name;
    do {
        name = faker.helpers.arrayElement([faker.science.chemicalElement().name, faker.animal.type(), faker.color.human()]);
        name = name[0].toUpperCase() + name.slice(1);
    } while (draft.includes(name));
    return name;
}

function showDraft() {
    $("moveList").innerHTML = "";
    draft.forEach((name, index) => {
        const item = document.createElement("li");
        item.className = "list-group-item d-flex align-items-center gap-2";
        item.innerHTML = `<span class="drag-handle" title="Drag">☰</span>
            <input class="form-control form-control-sm">
            <button class="btn btn-sm btn-danger">Delete</button>`;
        const input = item.querySelector("input");
        input.value = name;
        input.oninput = () => {
            draft[index] = input.value.trim();
            checkDraft();
        };
        item.querySelector("button").onclick = () => {
            draft.splice(index, 1);
            showDraft();
        };
        $("moveList").append(item);
    });
    checkDraft();
}

function checkDraft() {
    let error = "";
    if (draft.length < 3 || draft.length % 2 === 0) {
        error = "Use an odd number of moves, at least 3.";
    } else if (draft.includes("")) {
        error = "Move names cannot be empty.";
    } else if (new Set(draft.map(name => name.toLowerCase())).size !== draft.length) {
        error = "Move names must be unique.";
    }
    $("settingsError").textContent = error;
    $("saveButton").disabled = error !== "";
}

$("settingsModal").addEventListener("show.bs.modal", () => {
    draft = [...moves];
    showDraft();
});

$("addButton").onclick = () => {
    draft.push(randomName());
    showDraft();
};

$("saveButton").onclick = () => {
    moves = [...draft];
    bootstrap.Modal.getInstance($("settingsModal")).hide();
    newGame();
};

Sortable.create($("moveList"), {
    handle: ".drag-handle",
    onEnd: event => {
        const [moved] = draft.splice(event.oldIndex, 1);
        draft.splice(event.newIndex, 0, moved);
        showDraft();
    }
});

function addMessage(text, author) {
    const message = document.createElement("span");
    message.textContent = text;
    const name = document.createElement("b");
    name.textContent = `${author}: `;
    const line = document.createElement("p");
    line.append(name, message);
    $("chat").append(line);
    $("chat").scrollTop = $("chat").scrollHeight;
    return message;
}

$("chatForm").onsubmit = async event => {
    event.preventDefault();
    const question = $("question").value.trim();
    if (!question) {
        return;
    }
    addMessage(question, "You");
    $("question").value = "";
    $("askButton").disabled = true;
    const reply = addMessage("...", "Bot");
    try {
        reply.textContent = (await post("/api/assistant", { moves, question })).answer;
    } catch (error) {
        reply.textContent = error.message;
    }
    $("chat").scrollTop = $("chat").scrollHeight;
    $("askButton").disabled = false;
};

$("verifyButton").onclick = verify;
$("againButton").onclick = newGame;

newGame();
