
/* =========================================
   FORMATZ - INTERACTIVE HOMEPAGE
========================================= */

// INITIALIZE ICONS

function refreshIcons() {
    if (window.lucide) {
        lucide.createIcons();
    }
}

refreshIcons();


// MOBILE NAVIGATION

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

menuToggle.addEventListener("click", () => {
    navLinks.classList.toggle("show");
});

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        navLinks.classList.remove("show");
    });
});


// SEARCH ELEMENTS

const searchInput = document.getElementById("toolSearch");
const searchButton = document.getElementById("searchButton");
const suggestionsBox = document.getElementById("searchSuggestions");

const categoryCards = document.querySelectorAll(".category-card");
const noResults = document.getElementById("noResults");


// TOOLS AND CATEGORIES come from js/tool-data.js

const tools = FZ_TOOLS;
const categories = FZ_CATEGORIES.map(c => ({ ...c, category: c.id }));


// FILTER CATEGORY CARDS

function filterCategories(categoryValue) {

    const searchValue = categoryValue.toLowerCase().trim();

    let visibleCount = 0;

    // If the value is a category, show only that card
    const exactCard = [...categoryCards].some(card =>
        card.dataset.category.startsWith(searchValue));

    categoryCards.forEach(card => {

        const categoryName = card.innerText.toLowerCase();
        const categoryData = card.dataset.category.toLowerCase();

        const matches = exactCard
            ? categoryData.startsWith(searchValue)
            : categoryName.includes(searchValue) ||
              categoryData.includes(searchValue);

        card.style.display = matches ? "flex" : "none";

        if (matches) {
            visibleCount++;
        }

    });

    noResults.style.display =
        visibleCount === 0 ? "block" : "none";

    document.getElementById("categories").scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// SHOW SEARCH SUGGESTIONS

function showSuggestions(query) {

    const value = query.toLowerCase().trim();

    if (!value) {
        hideSuggestions();
        return;
    }

    const matchingTools = tools
        .filter(tool =>
            tool.name.toLowerCase().includes(value) ||
            tool.description.toLowerCase().includes(value)
        )
        .slice(0, 6);

    const matchingCategories = categories
        .filter(category =>
            category.name.toLowerCase().includes(value)
        )
        .slice(0, 3);

    let html = "";

    if (matchingTools.length > 0) {

        html += `<div class="suggestion-heading">TOOLS</div>`;

        matchingTools.forEach((tool, index) => {

            html += `
                <button
                    class="suggestion-item"
                    type="button"
                    data-type="tool"
                    data-index="${index}"
                    role="option"
                >
                    <i data-lucide="${tool.icon}"></i>

                    <span class="suggestion-info">
                        <strong>${tool.name}</strong>
                        <span>${tool.description}</span>
                    </span>

                    <i data-lucide="arrow-up-right" class="suggestion-arrow"></i>
                </button>
            `;

        });

    }

    if (matchingCategories.length > 0) {

        html += `<div class="suggestion-heading">CATEGORIES</div>`;

        matchingCategories.forEach((category, index) => {

            html += `
                <button
                    class="suggestion-item"
                    type="button"
                    data-type="category"
                    data-index="${index}"
                    role="option"
                >
                    <i data-lucide="grid-2x2"></i>

                    <span class="suggestion-info">
                        <strong>${category.name}</strong>
                        <span>${category.description}</span>
                    </span>

                    <i data-lucide="arrow-up-right" class="suggestion-arrow"></i>
                </button>
            `;

        });

    }

    if (!html) {
        html = `
            <div class="suggestion-empty">
                No matching tools found. Try another keyword.
            </div>
        `;
    }

    suggestionsBox.innerHTML = html;

    suggestionsBox.classList.add("show");
    searchInput.setAttribute("aria-expanded", "true");

    refreshIcons();

}


// HIDE SUGGESTIONS

function hideSuggestions() {

    suggestionsBox.classList.remove("show");
    searchInput.setAttribute("aria-expanded", "false");

}


// SELECT A SUGGESTION

suggestionsBox.addEventListener("click", event => {

    const selected = event.target.closest(".suggestion-item");

    if (!selected) return;

    const index = Number(selected.dataset.index);

    if (selected.dataset.type === "tool") {

        const matchingTools = tools
            .filter(tool =>
                tool.name.toLowerCase().includes(
                    searchInput.value.toLowerCase().trim()
                ) ||
                tool.description.toLowerCase().includes(
                    searchInput.value.toLowerCase().trim()
                )
            )
            .slice(0, 6);

        const tool = matchingTools[index];

        if (tool) {
            searchInput.value = tool.name;
            fzGo(`tool.html?id=${tool.id}`);
        }

    } else {

        const matchingCategories = categories
            .filter(category =>
                category.name.toLowerCase().includes(
                    searchInput.value.toLowerCase().trim()
                )
            )
            .slice(0, 3);

        const category = matchingCategories[index];

        if (category) {
            searchInput.value = category.name;
            filterCategories(category.category);
        }

    }

    hideSuggestions();

});


// LIVE SEARCH

searchInput.addEventListener("input", () => {

    const query = searchInput.value.trim();

    if (!query) {

        categoryCards.forEach(card => {
            card.style.display = "flex";
        });

        noResults.style.display = "none";

        hideSuggestions();

        return;
    }

    showSuggestions(query);

});


// SEARCH BUTTON

searchButton.addEventListener("click", () => {

    const query = searchInput.value.trim();

    if (!query) {
        searchInput.focus();
        return;
    }

    const firstTool = tools.find(tool =>
        tool.name.toLowerCase().includes(query.toLowerCase()) ||
        tool.description.toLowerCase().includes(query.toLowerCase())
    );

    const firstCategory = categories.find(category =>
        category.name.toLowerCase().includes(query.toLowerCase())
    );

    if (firstTool) {
        filterCategories(firstTool.category);
    } else if (firstCategory) {
        filterCategories(firstCategory.category);
    } else {
        filterCategories(query);
    }

    hideSuggestions();

});


// ENTER KEY

searchInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchButton.click();
    }

    if (event.key === "Escape") {
        hideSuggestions();
    }

});


// POPULAR SEARCH CHIPS

document.querySelectorAll(".search-chip").forEach(chip => {

    chip.addEventListener("click", () => {

        searchInput.value = chip.dataset.search;

        showSuggestions(searchInput.value);

        searchButton.click();

    });

});


// CLICK OUTSIDE TO CLOSE SUGGESTIONS

document.addEventListener("click", event => {

    if (!event.target.closest(".search-wrapper")) {
        hideSuggestions();
    }

});


// REVEAL SECTIONS WHEN SCROLLING

const revealElements = document.querySelectorAll(
    ".category-card, .benefit-item, .workspace-card, .popular-tools-card"
);

if ("IntersectionObserver" in window) {

    const revealObserver = new IntersectionObserver(
        (entries, observer) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {
                    entry.target.classList.add("revealed");
                    observer.unobserve(entry.target);
                }

            });

        },
        { threshold: 0.12 }
    );

    revealElements.forEach(element => {
        element.classList.add("reveal-element");
        revealObserver.observe(element);
    });

}


// INITIALIZE

console.log("FormatZ animated homepage initialized successfully!");

