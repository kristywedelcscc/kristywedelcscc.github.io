# SPARK: Learning with AI

SPARK is a free, self-paced set of short modules that help students, faculty, K–12 educators and workforce learners use AI while keeping the judgment their own. Each module uses an AI topic as the setting for the real skill: thinking first, asking well, checking what comes back, and deciding for yourself.

This repository is the whole website. It is plain HTML, CSS and JavaScript, with no build step, so any college can copy it and run its own version.

Live site: https://kristywedelcscc.github.io/

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | **Think First**, a one-hour sampler ("See models disagree"). Learners ask two AI models the same question for their group, compare the answers, and decide what they believe. |
| `modules/index.html` | The modules hub: the course outline and links to every page. |
| `modules/m1-thinking.html` … `m8-your-own-case.html` | The eight modules. Each one is a single page with Learn, Practice and Record lessons. |
| `modules/engine.js` | The shared engine every module page runs on: course outline, saving, sign-in, quick checks, the "Your reasoning" panel and sending answers. |
| `modules/module.css` | Shared styles for all module pages, the hub and Think First. |
| `modules/checkin.html` | A follow-up check-in (about 4 weeks, 3 months and 6 months later). |
| `modules/about.html`, `glossary.html`, `workshops.html` | The About page, glossary and workshop list. |
| `modules/SPARK-Pilot-One-Pager.pdf` | The pilot one-pager linked from the About page. |
| `img/` | Screenshots used in Think First. |
| `apps-script/response-collector.gs` | The Google Apps Script that receives learners' answers and sorts them into a Google Sheet. |
| `SPARK-Page-Map.md` | A page-by-page map of every module: lessons, questions, what is tracked and why. |
| `.nojekyll` | Tells GitHub Pages to serve the files as they are. |

## Make your own copy

### 1. Copy the repository

Fork this repository, or download it and upload the files to a new repository of your own. If you want the site at `https://<your-account>.github.io/`, name the repository `<your-account>.github.io`. Any other name works too, and the site will be at `https://<your-account>.github.io/<repository-name>/`.

### 2. Turn on GitHub Pages

In your repository, go to **Settings > Pages**. Under "Build and deployment", choose **Deploy from a branch**, pick `main` and `/ (root)`, and save. After a minute or two the site is live at the address GitHub shows there.

The repository must be public for Pages to work on a free GitHub account.

### 3. Collect responses in your own Google Sheet

The pages send each learner's answers to a Google Sheet through a small Apps Script web app. **The copy you forked still points at the original project's Sheet, so change it before anyone uses your site.** Otherwise your learners' answers go to someone else's Sheet.

1. Create a new Google Sheet.
2. Open **Extensions > Apps Script**, delete the sample code, paste in the whole of `apps-script/response-collector.gs`, and save.
3. Click **Deploy > New deployment**. Choose type **Web app**, set "Execute as" to **Me** and "Who has access" to **Anyone**, then deploy and approve the permissions.
4. Copy the web app URL (it ends in `/exec`).
5. Paste it as `SHEET_URL` in **two** places:
   - `modules/engine.js`, in the `CONFIG` block near the top (used by every module, the hub and the check-in)
   - `index.html`, in the `CONFIG` block marked "Settings to fill in" (used by Think First)
6. Commit the change. Open any module with `?test=1` added to the address, finish a lesson, and check that a row appears in your Sheet.

The script makes its own tabs as data arrives: one per module (named by module id, such as `m1-thinking`), `think-first`, `checkin`, `Progress` (one row per finished lesson), `Learners` (one row per learner), `Codes to check` and `Scoring`.

When you change the script later, use **Deploy > Manage deployments**, edit the existing deployment and choose **New version**. A "New deployment" gives you a new address, which you would then have to paste into the pages again.

To run the site without collecting anything, set `SHEET_URL` to `""` in both places. Learners' work still saves in their own browser.

### 4. Other settings

- `BOODLEBOX_LINK` in `modules/engine.js` and `index.html`: the link learners use to open the AI tool. Change it to the tool your college uses.
- `VIDEO_ID` in `index.html`: the YouTube video shown in Think First.
- `GROUPS` in `index.html` and `COHORTS` in `modules/engine.js`: the learner groups (Student, Faculty, K–12 educator, Workforce, Technical). In Think First, each group has its own question to ask the models.
- Colors and fonts live in `modules/module.css`. Learner-facing pages refer to Columbus State Community College where content is adapted from its courses. Keep those credits, and change local details, such as a college's AI policy, to fit yours.

## How learners' data is handled

- Learners sign in with their email and no password. The email stays in their own browser. The page turns it into a short **SPARK code**, which links the same learner across modules and devices. The email itself is never sent. Rows sent to the Sheet carry the SPARK code with the name, organization, section and group the learner enters, their research-consent answer, and their answers.
- Work in progress is saved in the browser's local storage (keys starting with `spark-`), so learners can leave and come back on the same device.
- `?test=1` on any page marks that browser's rows as tests (`isTest = 1`) so they can be filtered out. `?test=0` turns it off.
- `?review=1` shows reviewer comment boxes on each lesson.

## Change or add a module

Each module page is an HTML file that sets `window.MODULE` and then loads `engine.js`. The easiest way to add a module is to copy an existing page, such as `modules/m4-roles.html`, and edit its `MODULE` block:

- `id`: a short unique id, such as `m9-my-topic`. It names the saved data and the Sheet tab.
- `title`, `introTitle`, `intro`: the page title and the opening screen.
- `steps`: the lessons, in order. Each has a `title`, a short `navTitle` for the outline, a `label` that starts with **Learn**, **Practice** or **Record** (the outline groups lessons by that word), learning objectives in `obj`, and a `body()` that returns the lesson's HTML.
- `labels`: a readable name for each answer field. These names appear in the "Your reasoning" panel and as Sheet columns.
- `required`: the fields a learner must fill in before they can submit.

Form fields in a lesson are saved automatically when they carry `data-k="fieldName"`. Then add the new page to the outline in `modules/index.html`. `SPARK-Page-Map.md` shows how each existing module is put together and is a good guide when writing a new one.

## Credits

Some lessons are adapted, with credit, from Columbus State Community College's course *Top 10 Things Students Should Know About Artificial Intelligence*. Credits appear on the pages where that content is used.
