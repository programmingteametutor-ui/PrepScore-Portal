# Interview portal

A GitHub Pages site that shows interviews and preparation ratings live from a Google Sheet and a Google Doc. **There is no sign-in.** Your team opens one private link.

No interview data is stored in this repository. A small script in your Sheet sends the data, but only to pages opened with the private team link.

> **Treat the team link like a password.** Anyone who has it can see every candidate's name, ratings and report. If it leaks, run `newTeamLink` in Apps Script and share the new one.

## Set up (once)

### 1. Put the site on GitHub
1. Create a repository, for example `interview-portal`. On a free GitHub plan it must be public for Pages to work.
2. Choose **Add file > Upload files** and upload everything here to the top level.
3. Go to **Settings > Pages**. Choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. Your site address is `https://YOUR-USERNAME.github.io/interview-portal/`.

### 2. Add the script to your Sheet
1. Open the interview Sheet and choose **Extensions > Apps Script**.
2. Delete what is there and paste in all of `Code.gs`.
3. At the top, fill in `DOC_LINK` (your report Doc) and `SITE_LINK` (your site address). Fill these in here only, not in the copy on GitHub.
4. Next to **Services**, press **+** and add **Google Sheets API**. Press **+** again and add **Google Docs API**. Keep the names `Sheets` and `Docs`.
5. Save, choose `setup` in the toolbar and press **Run**. Google asks for permission. As this is your own script, it may show a "not verified" notice: choose **Advanced**, then continue.
6. The execution log shows your **private team link**. Keep it.

### 3. Connect the two
1. In Apps Script choose **Deploy > New deployment**, type **Web app**.
2. Set **Execute as** to **Me** and **Who has access** to **Anyone**. Press **Deploy**.
3. Copy the web app address, which ends in `/exec`.
4. On GitHub, edit `config.js`, paste the address into `DATA_URL`, and commit.
5. After a minute or two, open your private team link.

### 4. Lock the Sheet and Doc
Set both files to **Restricted** in Share > General access. The portal keeps working, because the script runs as you. The account that deployed the script must keep access to both files.

## How updates work

Add or edit a row in the Sheet, or a tab in the Doc. An open page shows it within 5 minutes, or at once with **Refresh now**. If you ever change `Code.gs`, use **Deploy > Manage deployments > Edit > New version** so the address stays the same.

## Keeping new entries readable

**Sheet:** use the first tab, and keep the column names `student_name`, `role`, `client`, `interview_date`, `scenario_interview_type`, `Report`, `Done By` and `Report Link`. Add an optional `domain` column to set a domain yourself.

**Doc:** use one tab per report. Copy a recent report as the template and keep these parts:

| Part | Used for |
|---|---|
| Candidate Details table (name, client, role, round, date) | Matching the report to its Sheet row |
| Topic-wise Comparison table with a "Match Type" column | Topics covered or missed, and whether chat and mock covered them |
| Ratings table with rows for Scenario Chat, AI Mock and Combined | Separate chat and mock ratings |
| Gap table (gap, topics missing, recommendation) | Gaps and fixes |
| "Overall Preparation Effectiveness" with a percentage | The overall rating |
| "Strongest Preparation Area" and "Most Important Missed Area" | Strongest area and biggest gap |

To change how roles map to domains, edit the rules at the top of `data.js`.

## Never add to this repository

The private team link, the Sheet or Doc links, or exported data.
