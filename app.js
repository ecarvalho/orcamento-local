const STORAGE_KEY = "orcamento-pwa:v1";

const budgetForm = document.getElementById("budgetForm");
const budgetNameInput = document.getElementById("budgetName");
const budgetLimitInput = document.getElementById("budgetLimit");
const budgetList = document.getElementById("budgetList");
const budgetTemplate = document.getElementById("budgetTemplate");
const emptyState = document.getElementById("emptyState");
const budgetCount = document.getElementById("budgetCount");
const totalAvailable = document.getElementById("totalAvailable");
const totalSpent = document.getElementById("totalSpent");
const totalRemaining = document.getElementById("totalRemaining");
const importCsvButton = document.getElementById("importCsvButton");
const importCsvInput = document.getElementById("importCsvInput");
const exportCsvButton = document.getElementById("exportCsvButton");
const openCreateBudgetDialogButton = document.getElementById("openCreateBudgetDialogButton");
const createBudgetDialog = document.getElementById("createBudgetDialog");
const createExpenseDialog = document.getElementById("createExpenseDialog");
const createExpenseForm = document.getElementById("createExpenseForm");
const createExpenseDescriptionInput = document.getElementById("createExpenseDescription");
const createExpenseAmountInput = document.getElementById("createExpenseAmount");
const createExpenseDateInput = document.getElementById("createExpenseDate");
const editDialog = document.getElementById("editDialog");
const editForm = document.getElementById("editForm");
const editDialogTitle = document.getElementById("editDialogTitle");
const editTextLabel = document.getElementById("editTextLabel");
const editTextInput = document.getElementById("editTextInput");
const editAmountLabel = document.getElementById("editAmountLabel");
const editAmountInput = document.getElementById("editAmountInput");
const editDateField = document.getElementById("editDateField");
const editDateInput = document.getElementById("editDateInput");
const cancelEditButton = document.getElementById("cancelEditButton");
const cancelCreateBudgetButton = document.getElementById("cancelCreateBudgetButton");
const cancelCreateExpenseButton = document.getElementById("cancelCreateExpenseButton");

const moneyFormatter = new Intl.NumberFormat("pt-BR", {
	style: "currency",
	currency: "BRL",
});

const iconMarkup = {
	pencil: `<svg class="lucide lucide-pencil" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z" /><path d="m15 5 4 4" /></svg>`,
	"trash-2": `<svg class="lucide lucide-trash-2" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 11v6" /><path d="M14 11v6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" /><path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>`,
	upload: `<svg class="lucide lucide-upload" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12" /><path d="m17 8-5-5-5 5" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /></svg>`,
	download: `<svg class="lucide lucide-download" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3" /><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m7 10 5 5 5-5" /></svg>`,
	plus: `<svg class="lucide lucide-plus" xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14" /><path d="M12 5v14" /></svg>`,
};

const appState = {
	budgets: loadBudgets(),
};

let editContext = null;
let forcedOpenBudgetId = null;
let createExpenseBudgetId = null;

upgradeIconButtons(document);

budgetLimitInput.addEventListener("input", () => {
	applyDecimalMask(budgetLimitInput);
});

budgetList.addEventListener("input", (event) => {
	const input = event.target.closest(".expense-amount");
	if (input) {
		applyDecimalMask(input);
	}
});

createExpenseAmountInput.addEventListener("input", () => {
	applyDecimalMask(createExpenseAmountInput);
});

editAmountInput.addEventListener("input", () => {
	applyDecimalMask(editAmountInput);
});

budgetForm.addEventListener("submit", (event) => {
	event.preventDefault();

	const name = budgetNameInput.value.trim();
	const limit = parseDecimalValue(budgetLimitInput.value);

	if (!name || !Number.isFinite(limit) || limit < 0) {
		return;
	}

	appState.budgets.unshift({
		id: crypto.randomUUID(),
		name,
		limit,
		expenses: [],
		createdAt: new Date().toISOString(),
	});

	budgetForm.reset();
	createBudgetDialog.close();
	saveAndRender();
});

openCreateBudgetDialogButton.addEventListener("click", () => {
	createBudgetDialog.showModal();
	budgetNameInput.focus();
});

cancelCreateBudgetButton.addEventListener("click", () => {
	createBudgetDialog.close();
});

createBudgetDialog.addEventListener("close", () => {
	budgetForm.reset();
});

createExpenseForm.addEventListener("submit", (event) => {
	event.preventDefault();
	const budgetId = createExpenseBudgetId;
	const description = createExpenseDescriptionInput.value.trim();
	const amount = parseDecimalValue(createExpenseAmountInput.value);
    const expenseDate = createExpenseDateInput.value;

	if (!budgetId || !description || !Number.isFinite(amount) || amount < 0 || !expenseDate) {
		return;
	}

	const budget = appState.budgets.find((item) => item.id === budgetId);
	if (!budget) {
		return;
	}

	budget.expenses.unshift({
		id: crypto.randomUUID(),
		description,
		amount,
		createdAt: toStoredDate(expenseDate),
	});

	createExpenseDialog.close();
	forcedOpenBudgetId = budgetId;
	saveAndRender();
});

cancelCreateExpenseButton.addEventListener("click", () => {
	createExpenseDialog.close();
});

createExpenseDialog.addEventListener("close", () => {
	createExpenseForm.reset();
	createExpenseBudgetId = null;
});

budgetList.addEventListener("click", (event) => {
	const openCreateExpenseButton = event.target.closest(".open-create-expense-dialog-button");
	if (openCreateExpenseButton) {
		const budgetCard = openCreateExpenseButton.closest(".budget-card");
		const budgetId = budgetCard?.dataset.budgetId;
		const budget = appState.budgets.find((item) => item.id === budgetId);
		if (!budget) {
			return;
		}

		createExpenseBudgetId = budget.id;
		createExpenseDateInput.value = getTodayInputDate();
		createExpenseDialog.showModal();
		createExpenseDescriptionInput.focus();
		return;
	}

	const editButton = event.target.closest(".edit-budget-button");
	if (editButton) {
		const card = editButton.closest(".budget-card");
		const budgetId = card?.dataset.budgetId;
		const budget = appState.budgets.find((item) => item.id === budgetId);
		if (!budget) {
			return;
		}

		openBudgetEditDialog(budget);
		return;
	}

	const editExpenseButton = event.target.closest(".edit-expense-button");
	if (editExpenseButton) {
		const budgetCard = editExpenseButton.closest(".budget-card");
		const budgetId = budgetCard?.dataset.budgetId;
		const expenseId = editExpenseButton.dataset.expenseId;
		const budget = appState.budgets.find((item) => item.id === budgetId);
		const expense = budget?.expenses.find((item) => item.id === expenseId);
		if (!budget || !expense) {
			return;
		}

		openExpenseEditDialog(budget, expense);
		return;
	}

	const removeExpenseButton = event.target.closest(".remove-expense-button");
	if (removeExpenseButton) {
		const budgetCard = removeExpenseButton.closest(".budget-card");
		const budgetId = budgetCard?.dataset.budgetId;
		const expenseId = removeExpenseButton.dataset.expenseId;
		const budget = appState.budgets.find((item) => item.id === budgetId);
		if (!budget) {
			return;
		}

		const expense = budget.expenses.find((item) => item.id === expenseId);
		if (!expense || !window.confirm(`Excluir o gasto \"${expense.description}\"?`)) {
			return;
		}

		budget.expenses = budget.expenses.filter((item) => item.id !== expenseId);
		saveAndRender();
		return;
	}

	const removeButton = event.target.closest(".remove-budget-button");
	if (removeButton) {
		const card = removeButton.closest(".budget-card");
		const budgetId = card?.dataset.budgetId;
		const budget = appState.budgets.find((item) => item.id === budgetId);
		if (!budget || !window.confirm(`Excluir o orçamento \"${budget.name}\"?`)) {
			return;
		}

		appState.budgets = appState.budgets.filter((item) => item.id !== budgetId);
		saveAndRender();
	}
});

editForm.addEventListener("submit", (event) => {
	event.preventDefault();

	if (!editContext) {
		return;
	}

	const textValue = editTextInput.value.trim();
	const amountValue = parseDecimalValue(editAmountInput.value);

	if (!textValue || !Number.isFinite(amountValue) || amountValue < 0) {
		window.alert("Informe dados válidos.");
		return;
	}

	if (editContext.kind === "budget") {
		const budget = appState.budgets.find((item) => item.id === editContext.budgetId);
		if (!budget) {
			return;
		}

		budget.name = textValue;
		budget.limit = amountValue;
	} else {
		const budget = appState.budgets.find((item) => item.id === editContext.budgetId);
		const expense = budget?.expenses.find((item) => item.id === editContext.expenseId);
		if (!budget || !expense) {
			return;
		}
		if (!editDateInput.value) {
			window.alert("Informe uma data válida.");
			return;
		}

		expense.description = textValue;
		expense.amount = amountValue;
		expense.createdAt = toStoredDate(editDateInput.value);
	}

	closeEditDialog();
	saveAndRender();
});

cancelEditButton.addEventListener("click", () => {
	closeEditDialog();
});

editDialog.addEventListener("close", () => {
	editContext = null;
});

importCsvButton.addEventListener("click", () => {
	importCsvInput.click();
});

importCsvInput.addEventListener("change", async () => {
	const file = importCsvInput.files?.[0];
	importCsvInput.value = "";
	if (!file) {
		return;
	}

	const content = await file.text();
	const importedBudgets = parseCsv(content);
	if (importedBudgets.length === 0) {
		window.alert("CSV inválido ou vazio.");
		return;
	}

	appState.budgets = importedBudgets;
	saveAndRender();
});

exportCsvButton.addEventListener("click", () => {
	const csv = buildCsv(appState.budgets);
	const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
	const url = URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `orcamentos-${new Date().toISOString().slice(0, 10)}.csv`;
	link.click();
	URL.revokeObjectURL(url);
});

if ("serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("sw.js?v=16").catch(() => {
			// Ignorado: o app continua funcionando sem cache offline.
		});
	});
}

render();

function saveAndRender() {
	saveBudgets(appState.budgets);
	render();
}

function applyDecimalMask(input) {
	const digits = String(input.value || "").replace(/\D/g, "");
	if (!digits) {
		input.value = "";
		return;
	}

	const cents = digits.padStart(3, "0");
	const integerPart = cents.slice(0, -2).replace(/^0+(?=\d)/, "") || "0";
	const decimalPart = cents.slice(-2);
	const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	input.value = `${formattedInteger},${decimalPart}`;
	input.setSelectionRange(input.value.length, input.value.length);
}

function parseDecimalValue(value) {
	const digits = String(value || "").replace(/\D/g, "");
	if (!digits) {
		return NaN;
	}

	return Number(digits) / 100;
}

function formatDecimalNumber(value) {
	return value.toFixed(2).replace(".", ",");
}

function upgradeIconButtons(root) {
	root.querySelectorAll("[data-icon]").forEach((placeholder) => {
		const button = placeholder.closest("button");
		if (!button) {
			return;
		}

		const iconName = placeholder.dataset.icon;
		const svg = iconMarkup[iconName];
		if (!svg) {
			return;
		}

		placeholder.outerHTML = svg;
	});
}

function createIconButton({ iconName, title, className, expenseId }) {
	const button = document.createElement("button");
	button.type = "button";
	button.className = className;
	button.title = title;
	button.setAttribute("aria-label", title);
	if (expenseId) {
		button.dataset.expenseId = expenseId;
	}
	button.innerHTML = `<span class="sr-only">${title}</span><span data-icon="${iconName}" aria-hidden="true"></span>`;
	upgradeIconButtons(button);
	return button;
}

function openBudgetEditDialog(budget) {
	editContext = { kind: "budget", budgetId: budget.id };
	editDialogTitle.textContent = "Editar orçamento";
	editTextLabel.textContent = "Nome";
	editAmountLabel.textContent = "Valor total disponível";
	editDateField.classList.add("hidden");
	editDateInput.required = false;
	editDateInput.value = "";
	editTextInput.maxLength = 80;
	editTextInput.value = budget.name;
	editAmountInput.value = formatDecimalNumber(budget.limit);
	editDialog.showModal();
	editTextInput.focus();
}

function openExpenseEditDialog(budget, expense) {
	editContext = { kind: "expense", budgetId: budget.id, expenseId: expense.id };
	editDialogTitle.textContent = "Editar gasto";
	editTextLabel.textContent = "Descrição";
	editAmountLabel.textContent = "Valor do gasto";
	editDateField.classList.remove("hidden");
	editDateInput.required = true;
	editDateInput.value = toDateInputValue(expense.createdAt);
	editTextInput.maxLength = 100;
	editTextInput.value = expense.description;
	editAmountInput.value = formatDecimalNumber(expense.amount);
	editDialog.showModal();
	editTextInput.focus();
}

function closeEditDialog() {
	editContext = null;
	editForm.reset();
	editDateField.classList.add("hidden");
	editDateInput.required = false;
	editDialog.close();
}

function getTodayInputDate() {
	return toDateInputValue(new Date().toISOString());
}

function toDateInputValue(value) {
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) {
		const now = new Date();
		return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
	}

	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function toStoredDate(dateValue) {
	return `${dateValue}T12:00:00`;
}

function render() {
	const openBudgetIds = new Set(
		Array.from(budgetList.querySelectorAll("details.budget-card[open]")).map((card) => card.dataset.budgetId)
	);
	if (forcedOpenBudgetId) {
		openBudgetIds.add(forcedOpenBudgetId);
	}

	budgetList.innerHTML = "";

	const totals = appState.budgets.reduce(
		(accumulator, budget) => {
			const spent = getBudgetSpent(budget);
			accumulator.available += budget.limit;
			accumulator.spent += spent;
			accumulator.remaining += budget.limit - spent;
			return accumulator;
		},
		{ available: 0, spent: 0, remaining: 0 }
	);

	totalAvailable.textContent = formatMoney(totals.available);
	totalSpent.textContent = formatMoney(totals.spent);
	totalRemaining.textContent = formatMoney(totals.remaining);
	budgetCount.textContent = `${appState.budgets.length} item${appState.budgets.length === 1 ? "" : "s"}`;
	emptyState.classList.toggle("hidden", appState.budgets.length > 0);

	for (const budget of appState.budgets) {
		const card = renderBudgetCard(budget);
		card.open = openBudgetIds.has(budget.id);
		budgetList.appendChild(card);
	}

	forcedOpenBudgetId = null;
}

function renderBudgetCard(budget) {
	const card = budgetTemplate.content.firstElementChild.cloneNode(true);
	upgradeIconButtons(card);
	card.dataset.budgetId = budget.id;

	const spent = getBudgetSpent(budget);
	const remaining = budget.limit - spent;

	card.querySelector(".budget-title").textContent = budget.name;
	card.querySelector(".budget-meta").textContent = `${budget.expenses.length} gasto${budget.expenses.length === 1 ? "" : "s"}`;
	card.querySelector(".budget-limit").textContent = formatMoney(budget.limit);
	card.querySelector(".budget-spent").textContent = formatMoney(spent);
	card.querySelector(".budget-remaining").textContent = formatMoney(remaining);

	const budgetActions = card.querySelector(".budget-actions");
	budgetActions.replaceChildren(
		createIconButton({
			iconName: "pencil",
			title: "Editar orçamento",
			className: "secondary-button icon-button edit-budget-button",
		}),
		createIconButton({
			iconName: "trash-2",
			title: "Excluir orçamento",
			className: "danger-button icon-button remove-budget-button",
		})
	);

	const expenseList = card.querySelector(".expense-list");
	const expenseEmptyState = card.querySelector(".budget-empty-expenses");
	expenseList.innerHTML = "";
	expenseEmptyState.classList.toggle("hidden", budget.expenses.length > 0);

	for (const expense of budget.expenses) {
		const item = document.createElement("li");

		const descriptionWrap = document.createElement("div");
		const description = document.createElement("strong");
		description.textContent = expense.description;
		const details = document.createElement("small");
		details.textContent = formatDate(expense.createdAt);

		descriptionWrap.append(description, details);

		const amount = document.createElement("span");
		amount.className = "expense-amount-value";
		amount.textContent = formatMoney(expense.amount);

		const editButton = createIconButton({
			iconName: "pencil",
			title: "Editar gasto",
			className: "secondary-button icon-button edit-expense-button",
			expenseId: expense.id,
		});

		const removeButton = createIconButton({
			iconName: "trash-2",
			title: "Excluir gasto",
			className: "danger-button icon-button remove-expense-button",
			expenseId: expense.id,
		});

		const actions = document.createElement("div");
		actions.className = "expense-actions";
		actions.append(amount, editButton, removeButton);

		item.append(descriptionWrap, actions);
		expenseList.appendChild(item);
	}

	return card;
}

function getBudgetSpent(budget) {
	return budget.expenses.reduce((sum, expense) => sum + expense.amount, 0);
}

function formatMoney(value) {
	return moneyFormatter.format(value);
}

function formatDate(value) {
	return new Date(value).toLocaleDateString("pt-BR");
}

function loadBudgets() {
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) {
			return [];
		}

		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed : [];
	} catch {
		return [];
	}
}

function saveBudgets(budgets) {
	localStorage.setItem(STORAGE_KEY, JSON.stringify(budgets));
}

function buildCsv(budgets) {
	const rows = [
		["orcamento_id", "orcamento_nome", "orcamento_total", "gasto_id", "gasto_descricao", "gasto_valor", "gasto_data"],
	];

	for (const budget of budgets) {
		if (budget.expenses.length === 0) {
			rows.push([
				budget.id,
				budget.name,
				budget.limit,
				"",
				"",
				"",
				"",
			]);
			continue;
		}

		for (const expense of budget.expenses) {
			rows.push([
				budget.id,
				budget.name,
				budget.limit,
				expense.id,
				expense.description,
				expense.amount,
				expense.createdAt,
			]);
		}
	}

	return rows.map((row) => row.map(csvEscape).join(",")).join("\n");
}

function parseCsv(text) {
	const rows = parseCsvRows(text);
	if (rows.length < 2) {
		return [];
	}

	const header = rows[0].map((value) => value.trim().toLowerCase());
	const budgetIdIndex = header.indexOf("orcamento_id");
	const budgetNameIndex = header.indexOf("orcamento_nome");
	const budgetTotalIndex = header.indexOf("orcamento_total");
	const expenseIdIndex = header.indexOf("gasto_id");
	const expenseDescriptionIndex = header.indexOf("gasto_descricao");
	const expenseAmountIndex = header.indexOf("gasto_valor");
	const expenseDateIndex = header.indexOf("gasto_data");

	if (budgetIdIndex < 0 || budgetNameIndex < 0 || budgetTotalIndex < 0) {
		return [];
	}

	const budgetsById = new Map();

	for (const row of rows.slice(1)) {
		const budgetId = row[budgetIdIndex]?.trim() || crypto.randomUUID();
		const name = row[budgetNameIndex]?.trim();
		const limit = Number(row[budgetTotalIndex]);

		if (!name || !Number.isFinite(limit) || limit < 0) {
			continue;
		}

		if (!budgetsById.has(budgetId)) {
			budgetsById.set(budgetId, {
				id: budgetId,
				name,
				limit,
				expenses: [],
				createdAt: new Date().toISOString(),
			});
		}

		const expenseDescription = expenseDescriptionIndex >= 0 ? row[expenseDescriptionIndex]?.trim() : "";
		const expenseAmount = expenseAmountIndex >= 0 ? Number(row[expenseAmountIndex]) : NaN;

		if (expenseDescription && Number.isFinite(expenseAmount)) {
			const budget = budgetsById.get(budgetId);
			budget.expenses.push({
				id: expenseIdIndex >= 0 && row[expenseIdIndex]?.trim() ? row[expenseIdIndex].trim() : crypto.randomUUID(),
				description: expenseDescription,
				amount: expenseAmount,
				createdAt: expenseDateIndex >= 0 && row[expenseDateIndex]?.trim() ? row[expenseDateIndex].trim() : new Date().toISOString(),
			});
		}
	}

	return Array.from(budgetsById.values());
}

function parseCsvRows(text) {
	const rows = [];
	let currentRow = [];
	let currentValue = "";
	let insideQuotes = false;

	for (let index = 0; index < text.length; index += 1) {
		const character = text[index];

		if (insideQuotes) {
			if (character === '"' && text[index + 1] === '"') {
				currentValue += '"';
				index += 1;
			} else if (character === '"') {
				insideQuotes = false;
			} else {
				currentValue += character;
			}
			continue;
		}

		if (character === '"') {
			insideQuotes = true;
			continue;
		}

		if (character === ',') {
			currentRow.push(currentValue);
			currentValue = "";
			continue;
		}

		if (character === '\n') {
			currentRow.push(currentValue);
			rows.push(currentRow);
			currentRow = [];
			currentValue = "";
			continue;
		}

		if (character !== '\r') {
			currentValue += character;
		}
	}

	if (currentValue.length > 0 || currentRow.length > 0) {
		currentRow.push(currentValue);
		rows.push(currentRow);
	}

	return rows.filter((row) => row.some((value) => value !== ""));
}

function csvEscape(value) {
	const text = String(value ?? "");
	if (/[",\n;]/.test(text)) {
		return `"${text.replace(/"/g, '""')}"`;
	}
	return text;
}
