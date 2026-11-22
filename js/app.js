/* ==========================================================================
   EXPENSE TRACKER — app logic
   Add / delete expenses, totals by category, monthly total.
   Expenses persist in localStorage.
   ========================================================================== */
(function () {
  "use strict";

  var STORAGE_KEY = "expense-tracker:v1";
  var CATEGORIES = {
    Food: "🍔",
    Transport: "🚌",
    Housing: "🏠",
    Entertainment: "🎬",
    Shopping: "🛍️",
    Health: "💊",
    Bills: "🧾",
    Other: "📦"
  };

  var form = document.getElementById("expense-form");
  var nameInput = document.getElementById("expense-name");
  var amountInput = document.getElementById("expense-amount");
  var categoryInput = document.getElementById("expense-category");
  var dateInput = document.getElementById("expense-date");
  var formError = document.getElementById("form-error");
  var clearAllBtn = document.getElementById("clear-all-btn");
  var monthFilter = document.getElementById("month-filter");
  var categoryFilter = document.getElementById("category-filter");
  var listEl = document.getElementById("expense-list");
  var listEmptyEl = document.getElementById("list-empty");
  var filterEmptyEl = document.getElementById("filter-empty");
  var categoryTotalsEl = document.getElementById("category-totals");
  var categoryEmptyEl = document.getElementById("category-empty");
  var statMonthTotal = document.getElementById("stat-month-total");
  var statMonthLabel = document.getElementById("stat-month-label");
  var statAllTotal = document.getElementById("stat-all-total");
  var statCount = document.getElementById("stat-count");
  var toastEl = document.getElementById("toast");
  var header = document.getElementById("site-header");
  var navToggle = document.getElementById("nav-toggle");
  var mobileMenu = document.getElementById("mobile-menu");

  var expenses = loadExpenses();
  var toastTimer = null;

  /* ---------- Storage ---------- */

  function loadExpenses() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (e) {
        return e && typeof e.id === "string" && typeof e.name === "string" &&
          typeof e.amount === "number" && isFinite(e.amount) &&
          typeof e.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(e.date);
      }).map(function (e) {
        return {
          id: e.id,
          name: e.name,
          amount: e.amount,
          category: CATEGORIES[e.category] ? e.category : "Other",
          date: e.date
        };
      });
    } catch (err) {
      return [];
    }
  }

  function saveExpenses() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
    } catch (err) {
      showToast("Couldn't save — browser storage is full or blocked");
    }
  }

  function makeId() {
    return "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  /* ---------- Pure helpers (testable) ---------- */

  function totalsByCategory(list) {
    var totals = {};
    list.forEach(function (e) {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    return totals;
  }

  function sumAmounts(list) {
    return list.reduce(function (sum, e) { return sum + e.amount; }, 0);
  }

  function monthKeyOf(dateStr) {
    return dateStr.slice(0, 7); // "YYYY-MM"
  }

  function monthLabel(key) {
    var parts = key.split("-");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, 1);
    return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  }

  function formatMoney(n) {
    return "$" + n.toFixed(2);
  }

  function formatDate(dateStr) {
    var parts = dateStr.split("-");
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }

  /* ---------- Actions ---------- */

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    return d.getFullYear() + "-" + m + "-" + day;
  }

  function addExpense(e) {
    e.preventDefault();
    var name = nameInput.value.trim();
    var amount = parseFloat(amountInput.value);
    var category = categoryInput.value;
    var date = dateInput.value;

    if (!name) { showError("Please enter what you bought."); nameInput.focus(); return; }
    if (!isFinite(amount) || amount <= 0) { showError("Please enter an amount greater than $0."); amountInput.focus(); return; }
    if (!date) { showError("Please pick a date."); dateInput.focus(); return; }
    hideError();

    expenses.unshift({
      id: makeId(),
      name: name,
      amount: Math.round(amount * 100) / 100,
      category: category,
      date: date
    });
    saveExpenses();
    nameInput.value = "";
    amountInput.value = "";
    dateInput.value = todayStr();
    nameInput.focus();
    render();
    showToast("Expense added");
  }

  function deleteExpense(id) {
    expenses = expenses.filter(function (e) { return e.id !== id; });
    saveExpenses();
    render();
    showToast("Expense deleted");
  }

  function showError(msg) {
    formError.textContent = msg;
    formError.classList.remove("hidden");
  }

  function hideError() {
    formError.classList.add("hidden");
    formError.textContent = "";
  }

  /* ---------- Rendering ---------- */

  function filteredExpenses() {
    var month = monthFilter.value;
    var cat = categoryFilter.value;
    return expenses.filter(function (e) {
      if (month !== "all" && monthKeyOf(e.date) !== month) return false;
      if (cat !== "all" && e.category !== cat) return false;
      return true;
    });
  }

  function renderMonthOptions() {
    var months = [];
    expenses.forEach(function (e) {
      var key = monthKeyOf(e.date);
      if (months.indexOf(key) === -1) months.push(key);
    });
    months.sort().reverse();
    var current = monthFilter.value;
    monthFilter.innerHTML = "";
    var allOpt = document.createElement("option");
    allOpt.value = "all";
    allOpt.textContent = "All months";
    monthFilter.appendChild(allOpt);
    months.forEach(function (key) {
      var opt = document.createElement("option");
      opt.value = key;
      opt.textContent = monthLabel(key);
      monthFilter.appendChild(opt);
    });
    monthFilter.value = months.indexOf(current) !== -1 ? current : "all";
  }

  function render() {
    renderMonthOptions();

    var now = new Date();
    var thisMonth = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0");
    var monthExpenses = expenses.filter(function (e) { return monthKeyOf(e.date) === thisMonth; });

    statMonthTotal.textContent = formatMoney(sumAmounts(monthExpenses));
    statMonthLabel.textContent = monthLabel(thisMonth) + " total";
    statAllTotal.textContent = formatMoney(sumAmounts(expenses));
    statCount.textContent = String(expenses.length);

    // Category totals (all time)
    var totals = totalsByCategory(expenses);
    var cats = Object.keys(totals).sort(function (a, b) { return totals[b] - totals[a]; });
    categoryTotalsEl.innerHTML = "";
    categoryEmptyEl.classList.toggle("hidden", cats.length !== 0);
    var max = cats.length ? totals[cats[0]] : 0;
    cats.forEach(function (cat) {
      var row = document.createElement("div");
      row.className = "cat-row";
      var nameEl = document.createElement("span");
      nameEl.className = "cat-name";
      nameEl.textContent = CATEGORIES[cat] + " " + cat;
      var bar = document.createElement("div");
      bar.className = "cat-bar";
      var fill = document.createElement("div");
      fill.className = "cat-fill";
      fill.style.width = max > 0 ? Math.max(3, Math.round((totals[cat] / max) * 100)) + "%" : "0%";
      bar.appendChild(fill);
      var amt = document.createElement("span");
      amt.className = "cat-amount";
      amt.textContent = formatMoney(totals[cat]);
      row.appendChild(nameEl);
      row.appendChild(bar);
      row.appendChild(amt);
      categoryTotalsEl.appendChild(row);
    });

    // Expense list
    var list = filteredExpenses();
    listEl.innerHTML = "";
    listEmptyEl.classList.toggle("hidden", expenses.length !== 0);
    filterEmptyEl.classList.toggle("hidden", !(expenses.length > 0 && list.length === 0));
    list.forEach(function (e) {
      var li = document.createElement("li");
      li.className = "expense-item";

      var emoji = document.createElement("span");
      emoji.className = "expense-emoji";
      emoji.setAttribute("aria-hidden", "true");
      emoji.textContent = CATEGORIES[e.category];
      li.appendChild(emoji);

      var main = document.createElement("div");
      main.className = "expense-main";
      var nameEl = document.createElement("p");
      nameEl.className = "expense-name";
      nameEl.textContent = e.name;
      var sub = document.createElement("p");
      sub.className = "expense-sub";
      sub.textContent = e.category + " · " + formatDate(e.date);
      main.appendChild(nameEl);
      main.appendChild(sub);
      li.appendChild(main);

      var amt = document.createElement("span");
      amt.className = "expense-amount";
      amt.textContent = formatMoney(e.amount);
      li.appendChild(amt);

      var del = document.createElement("button");
      del.type = "button";
      del.className = "delete-btn";
      del.textContent = "✕";
      del.setAttribute("aria-label", "Delete expense: " + e.name + ", " + formatMoney(e.amount));
      del.addEventListener("click", function () { deleteExpense(e.id); });
      li.appendChild(del);

      listEl.appendChild(li);
    });
  }

  /* ---------- Toast ---------- */

  function showToast(message) {
    toastEl.textContent = message;
    toastEl.classList.add("show");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }

  /* ---------- Wire up ---------- */

  form.addEventListener("submit", addExpense);
  clearAllBtn.addEventListener("click", function () {
    if (expenses.length === 0) { showToast("Nothing to clear"); return; }
    if (window.confirm("Delete all " + expenses.length + " expenses? This can't be undone.")) {
      expenses = [];
      saveExpenses();
      render();
      showToast("All expenses cleared");
    }
  });
  monthFilter.addEventListener("change", render);
  categoryFilter.addEventListener("change", render);

  window.addEventListener("scroll", function () {
    header.classList.toggle("scrolled", window.scrollY > 8);
  }, { passive: true });

  navToggle.addEventListener("click", function () {
    var open = mobileMenu.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  mobileMenu.querySelectorAll("a").forEach(function (a) {
    a.addEventListener("click", function () {
      mobileMenu.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function (el) { observer.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  document.getElementById("year").textContent = new Date().getFullYear();
  dateInput.value = todayStr();

  render();
})();
