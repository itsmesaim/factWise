# FactWise — Employee Dashboard

Frontend SDE Assessment submission. Built a dashboard using AG Grid in React to display and explore employee data.

## Stack

- React 18 + Vite
- AG Grid Community v35
- Plain CSS
- pdfjs-dist (PDF upload)
- SheetJS (Excel upload)

## Run it

```bash
npm install
npm run dev
```

For PDF and Excel upload support:

```bash
npm install pdfjs-dist xlsx
```

## What's inside

- AG Grid table with sorting, filtering, pagination
- Custom cell renderers — salary, performance rating bar, department, skills, status
- Quick search + CSV export
- Upload your own dataset (JSON, CSV, PDF, XLSX) with a 5-row preview
- Welcome screen on first load

## Refs

- [AG Grid Docs](https://www.ag-grid.com/react-data-grid/getting-started/)
- [Theming API](https://www.ag-grid.com/react-data-grid/theming/)
- [Cell Renderers](https://www.ag-grid.com/react-data-grid/component-cell-renderer/)
