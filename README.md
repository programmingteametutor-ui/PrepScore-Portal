# Interview portal

A GitHub Pages site that shows interviews and preparation ratings live from a Google Sheet and a Google Doc.

**No interview data is stored here.** Each visitor signs in with Google, and the page reads both files with that person's own access. Anyone without access to the files sees only the sign-in screen.

## Before you start: lock the files

If the Sheet or Doc is shared as "Anyone with the link", change it to **Restricted** (Share > General access) and add each viewer by email. Viewer access is enough.

## Set up (once, about four steps)

### 1. Put these files on GitHub
1. Create a repository, for example `interview-portal`. On a free GitHub plan it must be public for Pages to work.
2. Choose **Add file > Upload files** and upload `index.html`, `data.js`, `config.js` and `README.md` to the top level.
3. Go to **Settings > Pages**. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/ (root)`. Save.
4. Your address will be `https://YOUR-USERNAME.github.io/interview-portal/`.

### 2. Create a Google project
1. Open <https://console.cloud.google.com> and create a project.
2. In **APIs & Services > Library**, enable **Google Sheets API** and **Google Docs API**.

### 3. Set up sign-in
1. Open **Google Auth Platform** (also called the OAuth consent screen) and fill in the app name and your email.
2. Under **Audience**, choose **External** and leave it in **Testing**. Add every person who will use the portal under **Test users**. With a Google Workspace account you can choose **Internal** instead.
3. Under **Clients**, create a client of type **Web application**.
4. Under **Authorized JavaScript origins**, add `https://YOUR-USERNAME.github.io` with no path and no slash at the end. No redirect address is needed.
5. Copy the **Client ID**. Do not copy or upload the client secret.

### 4. Finish
1. Edit `config.js` on GitHub, paste the client ID between the quotes, and commit.
2. Open your address after a minute or two. Paste the Sheet and Doc links once, then sign in.
3. In Testing mode Google shows a "not verified" notice. Continue only on your own portal's address.

## How updates work

- Add or edit a row in the Sheet, or a tab in the Doc. An open page picks it up within 5 minutes, or at once with **Refresh now**.
- Google sign-in lasts about an hour. After that, press **Sign in again**.
- Change the interval with `REFRESH_MINUTES` in `config.js`.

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

The Sheet or Doc links, exported data, a client secret, or an API key.
