/**
 * @OnlyCurrentDoc
 */

function onOpen() {
    const ui = SpreadsheetApp.getUi();
    ui.createMenu('Expense Splitter')
        .addItem('Add Expense', 'showAddExpenseSidebar')
        .addItem('Setup Validation v4', 'setupValidation')
        .addItem('Auto Categorize', 'autoCategorize')
        .addSeparator()
        .addItem('Create New Event Sheet', 'showNewEventDialog')
        .addSeparator()
        .addItem('Generate Report', 'generateReport')
        .addToUi();
}

function showAddExpenseSidebar() {
    const html = HtmlService.createHtmlOutputFromFile('Sidebar')
        .setTitle('Add Expense')
        .setWidth(400);
    SpreadsheetApp.getUi().showSidebar(html);
}

function showNewEventDialog() {
    const html = HtmlService.createHtmlOutputFromFile('NewEvent')
        .setTitle('Create New Event Sheet')
        .setWidth(400)
        .setHeight(300);
    SpreadsheetApp.getUi().showModalDialog(html, 'Create New Event Sheet');
}

/**
 * Creates a copy of the current sheet for a new event.
 */
function createNewEvent(form) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const destFolder = DriveApp.getFileById(ss.getId()).getParents().next();

    // 1. Copy the file
    const newFile = DriveApp.getFileById(ss.getId()).makeCopy(form.eventName, destFolder);
    const newUrl = newFile.getUrl();

    // 2. Share it
    if (form.emails && form.emails.trim() !== '') {
        const emailList = form.emails.split(',').map(e => e.trim()).filter(e => e !== '');
        if (emailList.length > 0) {
            newFile.addEditors(emailList);
        }
    }

    // 3. Clear existing data in the NEW sheet
    const newSS = SpreadsheetApp.openByUrl(newUrl);

    const expSheet = newSS.getSheetByName('Expenses');
    if (expSheet) {
        const lr = expSheet.getLastRow();
        if (lr > 1) {
            // Clear all rows from 2 to end
            expSheet.getRange(2, 1, lr - 1, expSheet.getLastColumn()).clearContent();
        }
    }

    const peopleSheet = newSS.getSheetByName('People');
    if (peopleSheet) {
        const lr = peopleSheet.getLastRow();
        if (lr > 1) {
            peopleSheet.getRange(2, 1, lr - 1, 1).clearContent();
        }
    }

    const reportSheet = newSS.getSheetByName('Report');
    if (reportSheet) {
        reportSheet.clear();
    }

    return newUrl;
}

/**
 * Helper to get list of people from the 'People' sheet.
 * Assumes names are in Column A, starting row 2.
 */
function getPeople() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('People');
    if (!sheet) {
        // Auto-create if missing
        sheet = ss.insertSheet('People');
        sheet.getRange('A1').setValue('Name').setFontWeight('bold');
        return [];
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return [];

    const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
    // Filter empty rows and flatten
    return values.flat().filter(name => name && name.toString().trim() !== '');
}

/**
 * Sets up data validation for 'Paid By' (Col D) and 'Category' (Col F).
 */
function setupValidation() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const people = getPeople();

    if (people.length === 0) {
        SpreadsheetApp.getUi().alert('No people found in "People" sheet. Please add names first.');
        return;
    }

    let expenseSheet = ss.getSheetByName('Expenses');
    if (!expenseSheet) {
        expenseSheet = ss.insertSheet('Expenses');
        expenseSheet.appendRow(['Date', 'Merchant', 'Cost', 'Paid By', 'Split Between', 'Category']);
        expenseSheet.getRange(1, 1, 1, 6).setFontWeight('bold');
    } else {
        // Ensure header exists if sheet exists but might be old version
        const header = expenseSheet.getRange('F1').getValue();
        if (!header) expenseSheet.getRange('F1').setValue('Category').setFontWeight('bold');
    }

    // Paid By is Column D (4) - Single Select usually
    const payerValidation = SpreadsheetApp.newDataValidation()
        .requireValueInList(people)
        .setAllowInvalid(true)
        .build();
    expenseSheet.getRange('D2:D1000').setDataValidation(payerValidation);

    // Split Between is Column E (5) - Separate rule so it can be customized (Chips/Multi) independently
    const splitterValidation = SpreadsheetApp.newDataValidation()
        .requireValueInList(people)
        .setAllowInvalid(true)
        .build();
    expenseSheet.getRange('E2:E1000').setDataValidation(splitterValidation);

    // Category is Column F (6)
    const categories = ['Food', 'Entertainment', 'Hotel', 'Grocery', 'Shopping', 'Gas', 'Rideshare', 'Gifts', 'Other'];
    const catValidation = SpreadsheetApp.newDataValidation()
        .requireValueInList(categories)
        .setAllowInvalid(true)
        .build();
    expenseSheet.getRange('F2:F1000').setDataValidation(catValidation);

    SpreadsheetApp.getUi().alert('Validation updated for columns D (Payer), E (Split), and F (Category).');
}

/**
 * Auto-categorizes expenses based on keywords.
 */
function autoCategorize() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const sheet = ss.getSheetByName('Expenses');
    if (!sheet) return;

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) return;

    const range = sheet.getRange(2, 1, lastRow - 1, 6); // A to F
    const values = range.getValues();
    let updatedCount = 0;

    // Keywords map
    const keywords = {
        'Food': ['restaurant', 'cafe', 'coffee', 'starbucks', 'mcdonalds', 'burger', 'pizza', 'sushi', 'diner'],
        'Grocery': ['market', 'whole foods', 'trader joe', 'costco', 'safeway', 'kroger', 'tesco', 'walmart'],
        'Rideshare': ['uber', 'lyft', 'taxi', 'cab', 'grab'],
        'Gas': ['shell', 'bp', 'chevron', 'exxon', 'mobil', 'arco', '76', 'fuel', 'station'],
        'Hotel': ['hotel', 'motel', 'inn', 'resort', 'airbnb', 'marriott', 'hilton', 'hyatt', 'sheraton'],
        'Entertainment': ['cinema', 'movie', 'nintendo', 'steam', 'netflix', 'spotify', 'hbo', 'ticket', 'concert'],
        'Shopping': ['amazon', 'target', 'best buy', 'apple', 'nike', 'zara', 'h&m']
    };

    for (let i = 0; i < values.length; i++) {
        const merchant = values[i][1].toString().toLowerCase();
        const currentCat = values[i][5];

        // Only categorize if empty
        if (!currentCat || currentCat.toString().trim() === '') {
            let matched = null;

            for (const [cat, keys] of Object.entries(keywords)) {
                if (keys.some(k => merchant.includes(k))) {
                    matched = cat;
                    break;
                }
            }

            if (matched) {
                values[i][5] = matched;
                updatedCount++;
            }
        }
    }

    // Write back
    if (updatedCount > 0) {
        range.setValues(values);
        SpreadsheetApp.getUi().alert(`Auto-categorized ${updatedCount} expenses.`);
    } else {
        SpreadsheetApp.getUi().alert('No new categories assigned.');
    }
}

/**
 * Adds an expense row.
 * @param {Object} data {date, merchant, cost, paidBy, splitBetween, category}
 */
function addExpense(data) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Expenses');
    if (!sheet) {
        sheet = ss.insertSheet('Expenses');
        sheet.appendRow(['Date', 'Merchant', 'Cost', 'Paid By', 'Split Between', 'Category']);
        sheet.getRange(1, 1, 1, 6).setFontWeight('bold');
    }

    // splitBetween is array, join with comma
    const splitStr = Array.isArray(data.splitBetween) ? data.splitBetween.join(', ') : data.splitBetween;

    sheet.appendRow([
        data.date,
        data.merchant,
        data.cost,
        data.paidBy,
        splitStr,
        data.category || ''
    ]);
}

/**
 * Trigger that runs on every edit.
 * Auto-generates report if changes happen in 'Expenses' or 'People'.
 * Handles Multi-Select logic for Column E.
 */
function onEdit(e) {
    if (!e) return;
    const range = e.range;
    const sheet = range.getSheet();
    const name = sheet.getName();

    // --- Auto-Report ---
    if (name === 'Expenses' || name === 'People') {
        generateReport();
    }
}


/**
 * Logic to generate debt report.
 */
function generateReport() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const expenseSheet = ss.getSheetByName('Expenses');
    if (!expenseSheet) return;

    const data = expenseSheet.getDataRange().getValues();
    if (data.length < 2) return;

    const people = getPeople();
    if (people.length === 0) return;

    const balances = {};
    people.forEach(p => balances[p] = 0);

    // Process rows
    for (let i = 1; i < data.length; i++) {
        const row = data[i];
        // A: Date, B: Merchant, C: Cost, D: Paid By, E: Split Between
        const cost = parseFloat(row[2]);
        if (isNaN(cost)) continue;

        const paidBy = row[3].toString().trim();
        let splitRaw = row[4].toString().trim();

        // SMART DEFAULT: If 'Split Between' is empty, assume Everyone splits it.
        let shares = [];
        if (splitRaw === '') {
            shares = people;
        } else {
            shares = splitRaw.split(',').map(s => s.trim()).filter(s => s !== '');
        }

        if (shares.length === 0) continue;

        // Payer adds to positive balance
        if (balances.hasOwnProperty(paidBy)) {
            balances[paidBy] += cost;
        } else {
            balances[paidBy] = cost;
        }

        // Splitters subtract
        const shareAmount = cost / shares.length;
        shares.forEach(person => {
            if (balances.hasOwnProperty(person)) {
                balances[person] -= shareAmount;
            } else {
                balances[person] = -shareAmount;
            }
        });
    }

    printReport(balances);
}

function printReport(balances) {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Report');
    if (sheet) {
        sheet.clear();
    } else {
        sheet = ss.insertSheet('Report');
    }

    const names = Object.keys(balances);

    // 1. Summary Table
    sheet.getRange('A1').setValue('Summary').setFontWeight('bold').setFontSize(14);
    sheet.getRange('A2').setValue('Person');
    sheet.getRange('B2').setValue('Net Balance');

    let row = 3;
    names.forEach(name => {
        sheet.getRange(row, 1).setValue(name);
        const bal = balances[name];
        sheet.getRange(row, 2).setValue(bal).setNumberFormat('$0.00');

        if (bal > 0.01) sheet.getRange(row, 2).setBackground('#d9ead3'); // green
        if (bal < -0.01) sheet.getRange(row, 2).setBackground('#f4cccc'); // red

        row++;
    });

    // 2. Settlement Plan (Simplify Debts)
    row += 2;
    sheet.getRange(row, 1).setValue('Settlement Plan').setFontWeight('bold').setFontSize(14);
    row++;

    const settlement = calculateSettlement(balances);
    if (settlement.length === 0) {
        sheet.getRange(row, 1).setValue('All settled up!');
    } else {
        settlement.forEach(s => {
            sheet.getRange(row, 1).setValue(`${s.from} pays ${s.to}`);
            sheet.getRange(row, 2).setValue(s.amount).setNumberFormat('$0.00');
            row++;
        });
    }
}

/**
 * Basic algorithm to minimize transactions.
 * Matches biggest debtor with biggest creditor.
 * @param {Object} balances 
 */
function calculateSettlement(balances) {
    let debtors = [];
    let creditors = [];

    for (const [name, amount] of Object.entries(balances)) {
        // Round to 2 decimals to avoid float errors
        const amt = Math.round(amount * 100) / 100;
        if (amt < -0.01) debtors.push({ name, amount: amt }); // negative
        if (amt > 0.01) creditors.push({ name, amount: amt }); // positive
    }

    // Sort by magnitude desc
    debtors.sort((a, b) => a.amount - b.amount); // -100 before -10
    creditors.sort((a, b) => b.amount - a.amount); // 100 before 10

    const transactions = [];

    let d = 0;
    let c = 0;

    while (d < debtors.length && c < creditors.length) {
        let debtor = debtors[d];
        let creditor = creditors[c];

        // The amount to settle is min(|debt|, credit)
        const amount = Math.min(Math.abs(debtor.amount), creditor.amount);

        transactions.push({
            from: debtor.name,
            to: creditor.name,
            amount: amount
        });

        // Adjust
        debtor.amount += amount;
        creditor.amount -= amount;

        // Round again
        debtor.amount = Math.round(debtor.amount * 100) / 100;
        creditor.amount = Math.round(creditor.amount * 100) / 100;

        if (Math.abs(debtor.amount) < 0.01) d++;
        if (creditor.amount < 0.01) c++;
    }

    return transactions;
}
