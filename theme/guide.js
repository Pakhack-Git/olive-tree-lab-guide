// Menu, colours, search and the list "On this page" of the user guide. Everything also works when the pages are opened from a folder.
"use strict";

const root = document.documentElement;

// Light and dark

document.getElementById("theme").addEventListener("click", () => {
    const theme = root.dataset.theme === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    try { localStorage.setItem("guide-theme", theme); } catch { /* private window */ }
});

// The list of pages on small screens

const pages = document.getElementById("pages");
const menu = document.getElementById("menu");

function openMenu(isOpen) {
    pages.classList.toggle("open", isOpen);
    menu.setAttribute("aria-expanded", isOpen);
}

menu.addEventListener("click", () => openMenu(!pages.classList.contains("open")));
document.addEventListener("click", e => {
    if (!pages.contains(e.target) && !menu.contains(e.target)) openMenu(false);
});
pages.querySelector("[aria-current]")?.scrollIntoView({ block: "nearest" });

// Search

const box = document.getElementById("search");
const list = document.getElementById("hits");
const start = document.querySelector(".brand").href;
let chosen = -1;

const plain = text => text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const index = (window.guideIndex ?? []).map(part => ({ ...part, h: plain(`${part.page} ${part.title}`), b: plain(part.text) }));

function find(words) {
    const hits = [];
    for (const part of index) {
        let points = 0;
        for (const word of words) {
            const inTitle = part.h.includes(word);
            const inText = part.b.includes(word);
            if (!inTitle && !inText) { points = 0; break; }
            points += inTitle ? (new RegExp(`(^|\\W)${word.replace(/\W/g, "\\$&")}`).test(part.h) ? 12 : 7) : 0;
            points += inText ? Math.min(part.b.split(word).length - 1, 4) : 0;
        }
        if (points) hits.push({ part, points: points + (part.first ? 3 : 0) });
    }
    return hits.sort((a, b) => b.points - a.points).slice(0, 12).map(hit => hit.part);
}

function excerpt(part, words) {
    const start = Math.max(0, Math.min(...words.map(word => part.b.indexOf(word)).filter(at => at >= 0).concat(part.text.length)) - 40);
    const from = start >= part.text.length ? 0 : start;
    const text = (from > 0 ? "… " : "") + part.text.slice(from, from + 130) + (part.text.length > from + 130 ? " …" : "");
    return mark(text, words);
}

function mark(text, words) {
    const span = document.createElement("span");
    const pattern = new RegExp(`(${words.map(word => word.replace(/\W/g, "\\$&")).join("|")})`, "gi");
    text.split(pattern).forEach((piece, i) => {
        if (i % 2) { const m = document.createElement("mark"); m.textContent = piece; span.append(m); }
        else span.append(piece);
    });
    return span;
}

function search() {
    const words = plain(box.value).split(/\s+/).filter(word => word.length > 1);
    list.replaceChildren();
    chosen = -1;
    show(words.length > 0);
    if (!words.length) return;
    const hits = find(words);
    for (const part of hits) {
        const link = document.createElement("a");
        link.href = new URL(part.url, start);
        link.setAttribute("role", "option");
        const title = document.createElement("b");
        title.textContent = part.first ? part.page : `${part.page}: ${part.title}`;
        link.append(title, excerpt(part, words));
        const item = document.createElement("li");
        item.append(link);
        list.append(item);
    }
    if (!hits.length) {
        const item = document.createElement("li");
        item.className = "none";
        item.textContent = "Nothing found. Try one word, for example the name of a command.";
        list.append(item);
    }
}

function show(isVisible) {
    list.hidden = !isVisible;
    box.setAttribute("aria-expanded", isVisible);
}

function choose(step) {
    const links = [...list.querySelectorAll("a")];
    if (!links.length) return;
    links[chosen]?.removeAttribute("aria-selected");
    chosen = (chosen + step + links.length) % links.length;
    links[chosen].setAttribute("aria-selected", "true");
    links[chosen].scrollIntoView({ block: "nearest" });
}

box.addEventListener("input", search);
box.addEventListener("focus", () => { if (box.value) search(); });
box.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); choose(e.key === "ArrowDown" ? 1 : -1); }
    else if (e.key === "Enter") (list.querySelectorAll("a")[Math.max(chosen, 0)])?.click();
    else if (e.key === "Escape") { show(false); box.blur(); }
});
document.addEventListener("click", e => { if (!e.target.closest(".search")) show(false); });
document.addEventListener("keydown", e => {
    if (e.key === "Escape") openMenu(false);
    if (e.key === "/" && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); box.focus(); }
});

// On this page

const marks = [...document.querySelectorAll(".here a")];
if (marks.length && "IntersectionObserver" in window) {
    const heads = marks.map(link => document.getElementById(decodeURIComponent(link.hash.slice(1)))).filter(Boolean);
    const update = () => {
        const line = 120;
        let now = heads.findLastIndex(head => head.getBoundingClientRect().top < line);
        if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) now = heads.length - 1;
        marks.forEach((link, i) => link.classList.toggle("now", i === Math.max(now, 0)));
    };
    document.addEventListener("scroll", update, { passive: true });
    update();
}
