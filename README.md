# Business health check

Enter one year's income statement and balance sheets to get every key ratio, a health score, a cash flow
statement and a ranked action plan. All calculations run in the browser.

Numbers stay on the device unless someone saves a business, which stores it online with Firebase.

## Run it

Needs Node 20.11 or later. There is nothing to install.

```
npm start    # http://localhost:8080
npm test
```

Open it through the server: browsers block JavaScript modules when `index.html` is opened as a file.

## Put it online

The site is plain files, so any static host works. On Vercel, `vercel.json` makes it publish the files as they
are. Without it, Vercel runs `server.js`, which is only for local use, and every page says "Not found".

## How it fits together

Every change follows one path: **inputs → `assess()` → render the sections**.

| Folder | What it holds |
| --- | --- |
| `js/data/` | Industry targets, form fields, examples and currencies. No logic. |
| `js/core/` | All calculations, scoring and advice. Never touches the page, so it can be tested alone. |
| `js/cloud/` | Saving, listing and deleting businesses with Firebase. |
| `js/ui/` | The form, browser storage and one file per section of the results. |
| `js/main.js` | Starts the app and connects events. |
| `css/` | Colours and fonts in `base.css`, then one file per part of the page. |

## Saving online

There is no sign-in screen. The first save gives the browser an anonymous Firebase account, and
`firestore.rules` lets only that account reach what it saved. This means:

- Saved businesses open only in the browser that saved them.
- Clearing that browser's data removes access to them for good.

While `apiKey` in `js/data/firebase-config.js` is empty, saving online is switched off and its panel is hidden.
To connect a project, create it in the Firebase console with a web app and a Firestore database, then:

1. Copy the web app's settings into `js/data/firebase-config.js`.
2. Run `npx firebase-tools login`.
3. Run `npx firebase-tools deploy --only auth,firestore --project YOUR_PROJECT_ID`. This turns on anonymous
   accounts and publishes the rules.

To try changes without a real project, set `USE_EMULATORS` to true, put any text in `apiKey` and `projectId`,
and run `npx firebase-tools emulators:start --project demo-bhc`. This needs Java 21 or later.

## Common changes

- **Adjust or add an industry:** `js/data/industries.js`
- **Add advice:** write a rule in `js/core/actions.js` and add it to `RULES`
- **Change colours or fonts:** the variables at the top of `css/base.css`
- **Add an input:** `js/data/fields.js`, then use it in `js/core/analysis.js` and add it to each example

Field ids are also the keys for saved data, so renaming one loses what people have entered.
