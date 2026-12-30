# Business health check

Enter one year's income statement and balance sheets to get every key ratio, a health score, a cash flow
statement and a ranked action plan. It runs entirely in the browser. Numbers are saved only on your device.

## Run it

Needs Node 20.11 or later. There is nothing to install.

```
npm start    # http://localhost:8080
npm test
```

Open it through the server: browsers block JavaScript modules when `index.html` is opened as a file.

## How it fits together

Every change follows one path: **inputs → `assess()` → render the sections**.

| Folder | What it holds |
| --- | --- |
| `js/data/` | Industry targets, form fields, examples and currencies. No logic. |
| `js/core/` | All calculations, scoring and advice. Never touches the page, so it can be tested alone. |
| `js/ui/` | The form, browser storage and one file per section of the results. |
| `js/main.js` | Starts the app and connects events. |
| `css/` | Colours and fonts in `base.css`, then one file per part of the page. |

## Common changes

- **Adjust or add an industry:** `js/data/industries.js`
- **Add advice:** write a rule in `js/core/actions.js` and add it to `RULES`
- **Change colours or fonts:** the variables at the top of `css/base.css`
- **Add an input:** `js/data/fields.js`, then use it in `js/core/analysis.js` and add it to each example

Field ids are also the keys for saved data, so renaming one loses what people have entered.
