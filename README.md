# 📧 Job Application Email Automation

A **production-ready Node.js** automation tool that sends personalized job-application emails to a list of HR contacts from an Excel sheet, with your resume attached.

Built for real-world job hunting — handles duplicates, retries, daily limits, throttling, and crash recovery.

---

## ✨ Features

- 📊 **Excel + CSV support** — read HR contacts from `hr_list.xlsx` or `hr_list.csv`
- 🎯 **Personalized emails** — `[HR's Name]` and `{Company}` replaced per recipient
- 📎 **PDF resume attachment** — auto-attaches `resume.pdf` (skips gracefully if missing)
- 🛡️ **Duplicate prevention** — never emails the same person twice
- ✅ **Email validation** — invalid emails are skipped with reason logged
- 🔁 **Auto-retry** — failed emails retry up to `MAX_RETRIES` times with backoff
- ⏱️ **Configurable throttling** — delay between emails to avoid Gmail rate limits
- 📅 **Daily limit guard** — stops at `DAILY_SEND_LIMIT` to stay under Gmail caps
- 🔍 **Dry-run mode** — simulate the entire flow without sending real emails
- 🧪 **Test mode** — redirect all emails to one address for testing the template
- 📜 **HTML + plain-text** — rich HTML version with plain-text fallback
- 📝 **Full logging** — `sent.json`, `failed.json`, and timestamped `run-*.log`
- 🔄 **Resume from failure** — `npm run retry` reprocesses only failed entries
- 🏗️ **Modular architecture** — clean separation: config / services / utils / templates

---

## 📁 Project Structure

```
job-email-automation/
│
├── src/
│   ├── index.js                       # Entry point — wires everything together
│   ├── config/
│   │   └── index.js                   # Loads + validates .env
│   ├── services/
│   │   ├── excelService.js            # Reads Excel/CSV
│   │   ├── mailerService.js           # Nodemailer wrapper (SMTP, attachments)
│   │   └── emailQueueService.js       # Orchestrates send loop (retry, throttle, limits)
│   ├── utils/
│   │   ├── logger.js                  # Color-coded console + file logger
│   │   ├── validator.js               # Email + row validation
│   │   └── helpers.js                 # sleep, file checks, JSON log I/O
│   ├── templates/
│   │   └── emailTemplate.js           # Builds subject + HTML + plain-text body
│   └── logs/
│       ├── sent.json                  # All successfully-sent emails
│       ├── failed.json                # All failed emails (for retry)
│       └── run-*.log                  # One log file per run
│
├── hr_list.xlsx                       # Your HR contacts (sample provided)
├── hr_list.csv                        # CSV fallback (sample provided)
├── resume.pdf                         # YOUR RESUME — place here
├── .env                               # Your secret config (gitignored)
├── .env.example                       # Template for .env
├── .gitignore
├── package.json
└── README.md                          # ← you are here
```

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Gmail App Password

Gmail no longer accepts regular passwords for SMTP. You need a 16-character **App Password**.

1. Enable 2-Step Verification → <https://myaccount.google.com/security>
2. Generate an App Password → <https://myaccount.google.com/apppasswords>
   - Select app: **Mail**
   - Select device: **Other** → name it "Job Automation"
3. Copy the 16-character password (it will look like `abcd efgh ijkl mnop`).

### 3. Configure `.env`

Open `.env` and fill in:

```env
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=abcdefghijklmnop          # the 16-char app password, no spaces
SENDER_NAME=Your Name
```

### 4. Add your resume

Place your `resume.pdf` in the **project root** (same folder as `package.json`).

### 5. Fill in `hr_list.xlsx`

Open `hr_list.xlsx` and add HR contacts with these exact columns:

| SNo | Name         | Email                    | Title              | Company             |
|-----|--------------|--------------------------|--------------------|---------------------|
| 1   | Priya Sharma | priya@techcorp.com       | HR Manager         | TechCorp Solutions  |
| 2   | Rohan Mehta  | rohan.m@innovatelabs.com | Talent Acquisition | InnovateLabs        |

> 💡 You can also use `hr_list.csv` — the app auto-detects which file exists.

### 6. Test before going live

Always do a dry-run first to verify everything is wired up:

```bash
npm run dry-run
```

Then send a real test email to yourself:

```bash
npm run test-email
```

### 7. Send for real

```bash
npm start
```

---

## 📋 Available Commands

| Command              | What it does                                              |
|----------------------|-----------------------------------------------------------|
| `npm install`        | Install dependencies                                      |
| `npm start`          | Send emails to all contacts in `hr_list.xlsx`             |
| `npm run dry-run`    | Simulate the run — no real emails sent                    |
| `npm run test-email` | Send everything to `TEST_EMAIL_RECIPIENT` in `.env`       |
| `npm run retry`      | Reprocess only the contacts in `failed.json`              |
| `npm run reset`      | Clear `sent.json` and `failed.json` (start fresh)         |

---

## ⚙️ Configuration Reference (`.env`)

| Variable                    | Default              | Description                                     |
|-----------------------------|----------------------|-------------------------------------------------|
| `EMAIL_USER`                | —                    | Your Gmail address                              |
| `EMAIL_PASS`                | —                    | Gmail **App Password** (not regular password)   |
| `SMTP_HOST`                 | `smtp.gmail.com`     | SMTP host                                       |
| `SMTP_PORT`                 | `465`                | SMTP port (465 SSL or 587 STARTTLS)             |
| `SMTP_SECURE`               | `true`               | `true` for port 465, `false` for 587            |
| `SENDER_NAME`               | `Abhishek Gupta`     | Display name in "From" field                    |
| `EXCEL_FILE`                | `hr_list.xlsx`       | Path to Excel file (relative to project root)   |
| `CSV_FILE`                  | `hr_list.csv`        | CSV fallback                                    |
| `RESUME_PATH`               | `resume.pdf`         | Path to resume PDF                              |
| `DELAY_BETWEEN_EMAILS_MS`   | `8000`               | Wait between emails (ms) — avoid Gmail throttle |
| `DAILY_SEND_LIMIT`          | `400`                | Stop after N emails per day (Gmail cap ~500)    |
| `MAX_RETRIES`               | `2`                  | Retry attempts per failed email                 |
| `USE_HTML`                  | `true`               | Send HTML body (with plain-text fallback)       |
| `DRY_RUN`                   | `false`              | Simulate without sending                        |
| `TEST_MODE`                 | `false`              | Redirect all emails to test address             |
| `TEST_EMAIL_RECIPIENT`      | your `EMAIL_USER`    | Where to send test-mode emails                  |

> CLI flags (`--dry-run`, `--test`, `--retry`) override the `.env` values.

---

## 🔧 How It Works

1. **Load contacts** from `hr_list.xlsx` (or `hr_list.csv` if Excel is missing).
2. **Verify SMTP** connection before sending anything (fails fast on bad password).
3. **For each row:**
   - Validate the row (name, email format, company present).
   - Skip if email is already in `sent.json` (duplicate check).
   - Build personalized subject + body using the template.
   - Send via Nodemailer with `resume.pdf` attached.
   - On failure, retry up to `MAX_RETRIES` times with backoff.
   - Append result to `sent.json` or `failed.json` immediately (crash-safe).
   - Wait `DELAY_BETWEEN_EMAILS_MS` before the next send.
4. **Stop early** if `DAILY_SEND_LIMIT` is reached.
5. **Summary** printed at the end: sent / skipped / failed counts.

---

## 🛟 Troubleshooting

### "Invalid login: Username and Password not accepted"
You're using your regular Gmail password. Switch to an **App Password** (see step 2).

### "SMTP verification failed"
- Check internet connection.
- Verify `EMAIL_USER` and `EMAIL_PASS` are correct (no extra spaces).
- Ensure 2-Step Verification is enabled on your Google Account.

### "Excel file not found"
Make sure `hr_list.xlsx` is in the project root (same folder as `package.json`).

### Emails go to spam
- Send slowly — increase `DELAY_BETWEEN_EMAILS_MS` to 15000+.
- Don't include suspicious words (free, click here, etc.).
- Warm up your address — send a few emails per day first, then ramp up.

### Gmail blocks me after some emails
Lower `DAILY_SEND_LIMIT` to 100–200 and increase delay to 15–20 seconds.

---

## 📜 Email Template Preview

**Subject:** `Application for Full Stack Developer / Frontend Developer Role at {Company}`

**Body:** Personalized greeting with `[HR's Name]`, full pitch, attached resume, signed off with LinkedIn + phone + email.

To customize, edit `src/templates/emailTemplate.js`.

---

## 🔒 Safety Features

- ✅ Duplicate prevention via `sent.json`
- ✅ Invalid email skipping
- ✅ Daily send-limit guard
- ✅ Retry with exponential backoff
- ✅ Crash-safe logging (writes after every email)
- ✅ Graceful shutdown on Ctrl+C
- ✅ Attachment existence check
- ✅ SMTP pre-flight verification

---

## 📝 License

MIT — use freely for personal job applications.

---

**Author:** Abhishek Gupta
🔗 [LinkedIn](https://www.linkedin.com/in/abhishek-gupta-008274200) · 📧 abgupta1108@gmail.com · 📱 +91-8889797768
