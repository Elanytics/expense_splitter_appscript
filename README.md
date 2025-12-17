# Google Sheets Expense Splitter

A powerful expense splitting tool built for Google Sheets, featuring a custom sidebar for easy data entry and automated debt settlement reports.

## Features
*   **Sidebar UI**: Add expenses easily with a multi-select interface for shared costs.
*   **Event Factory**: Create brand new, isolated sheets for every trip ("Vegas", "Dinner") and automatically share them with friends.
*   **Manual Entry Support**: "Paid By" column has automated dropdown validation.
*   **Automated Reporting**: Calculates exactly who owes whom to settle debts efficiently.
*   **Git Tracked**: Code is managed locally and pushed to Google Sheets via Clasp.


## Setup Instructions

### Prerequisites
*   Node.js installed on your machine.
*   A Google Cloud Project (automatically handled by Clasp).

### 1. Initial Setup
Run the automated setup script in your terminal:

```bash
./user-setup.sh
```

Follow the prompts to:
1.  Log in to your Google Account.
2.  Create a new Sheet (or link an existing one).

### 2. Configure the "Master Sheet"
*This sheet acts as your template. All future trip sheets will be copied from this one.*

1.  Open your Master Sheet (The script prints the link after `npm run push`).
2.  Refresh the page to load the **Expense Splitter** menu.
3.  Click **Expense Splitter > Setup Validation v4**.
    *   This creates the `People` and `Expenses` sheets.
4.  Switch to the **Expenses** sheet.
5.  **Enable Chips & Multi-Select (Manual Step)**:
    *   Select **Column E** (Split Between).
    *   Go to **Data > Data Validation**.
    *   Click the rule for `Setup Validation v4` (for Column E).
    *   Check **"Allow multiple selections"**.
    *   Check **"Display style" -> "Chip"**.
    *   Click **Done**.

### 3. Usage (The Event Factory)
**Do not use the Master Sheet for actual trips.** Use it to spawn new sheets!

1.  Open Master Sheet.
2.  Click **Expense Splitter > Create New Event Sheet**.
3.  Enter:
    *   **Name**: "Vegas 2025"
    *   **Emails**: "bob@gmail.com, alice@yahoo.com"
4.  Click **Create & Share**.
5.  You get a brand new sheet with all the code, dropdowns, and chips ready to go!

---

## Hands-Free Mode
The app is designed to need zero clicks after setup.

*   **Smart Default**: If you leave "Split Between" **Empty**, the report assumes **Everyone splits it**. (Fastest data entry!)
*   **Auto-Update**: The debt report updates automatically whenever you edit the Expenses or People sheet.
*   **Grid UI**: Use the Chips dropdown in Column E to pick specific people (e.g. "Just Alice and Bob").


## Development
To make changes to the code:
1.  Edit `Code.js` or `Sidebar.html`.
2.  Run `npm run push` to upload changes.

## CI/CD Service (GitHub Actions)
You can automate deployment so that every time you push to GitHub, the code is updated in your Google Sheet.

### 1. Get your Clasp Credentials
After running the setup script (and logging in), your credentials are stored in `~/.clasprc.json`.
1.  Run `cat ~/.clasprc.json` in your terminal.
2.  Copy the entire JSON content.

### 2. Configure GitHub Secrets
1.  Go to your GitHub Repository -> Settings -> Secrets and variables -> Actions.
2.  New Repository Secret.
3.  Name: `CLASP_SECRET`.
4.  Value: Paste the JSON content you copied.
5.  Add Secret.

### 3. Verification
Push a change to the `main` branch. Go to the **Actions** tab in GitHub to watch the deployment succeed!

## Contributing
Contributions are welcome! Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct, and the process for submitting pull requests.

## License
This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

