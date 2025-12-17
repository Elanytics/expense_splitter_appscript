// test_logic.js
// This file extracts the core logic from Code.js for local testing

console.log("Running Expense Splitter Logic Tests...");

// --- MOCK DATA ---
// Expenses: [Date, Merchant, Cost, Paid By, Split Between]
const mockExpenses = [
    ['2023-01-01', 'Dinner', '100', 'Ravi', 'Ravi, Alice, Bob'], // 100/3 each. Ravi paid 100.
    ['2023-01-02', 'Uber', '30', 'Alice', 'Alice, Bob'],         // 15 each. Alice paid 30.
    ['2023-01-03', 'Snacks', '20', 'Bob', 'Ravi, Bob']           // 10 each. Bob paid 20.
];

// Expected Math:
// 1. Dinner: Ravi +100 (-33.33), Alice -33.33, Bob -33.33 -> Ravi net +66.66, Alice -33.33, Bob -33.33
// 2. Uber: Alice +30 (-15), Bob -15 -> Alice net +15, Bob -15
// 3. Snacks: Bob +20 (-10), Ravi -10 -> Bob net +10, Ravi -10

// Totals:
// Ravi: +66.66 - 10 = +56.66
// Alice: -33.33 + 15 = -18.33
// Bob: -33.33 - 15 + 10 = -38.33
// Sum: 56.66 - 18.33 - 38.33 = 0 (approx)

function runTest() {
    const balances = {};
    const people = ['Ravi', 'Alice', 'Bob'];
    people.forEach(p => balances[p] = 0);

    mockExpenses.forEach(row => {
        const cost = parseFloat(row[2]);
        const paidBy = row[3];
        const shares = row[4].split(',').map(s => s.trim());

        // Payer
        balances[paidBy] += cost;

        // Splitters
        const share = cost / shares.length;
        shares.forEach(p => balances[p] -= share);
    });

    console.log("Calculated Balances:", balances);

    const settlements = calculateSettlement(balances);
    console.log("\nSettlement Plan:", settlements);
}

// --- COPIED LOGIC FROM Code.js ---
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

runTest();
